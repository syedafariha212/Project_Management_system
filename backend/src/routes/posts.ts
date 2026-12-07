import { Router, type Request, type Response } from "express";
import mongoose, { Types } from "mongoose";
import { requireAuth } from "../middleware/auth";
import PollVote from "../models/PollVote";
import Post, { type IPoll, type IPost } from "../models/Post";
import User from "../models/User";

const router = Router();
const maxPageSize = 50;
const maxPollLifetimeMs = 30 * 24 * 60 * 60 * 1000;

router.use(requireAuth);

router.get("/", async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req, res);
  if (!userId) return;
  const rawLimit = req.query.limit;
  const limit = rawLimit === undefined ? 20 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > maxPageSize) {
    res.status(400).json({ message: `Limit must be an integer from 1 to ${maxPageSize}.` });
    return;
  }
  const filter: Record<string, unknown> = {
    $or: [{ visibility: "public" }, { author: new Types.ObjectId(userId) }],
  };
  if (req.query.before !== undefined) {
    if (typeof req.query.before !== "string" || !mongoose.isObjectIdOrHexString(req.query.before)) {
      res.status(400).json({ message: "Invalid feed cursor." });
      return;
    }
    filter._id = { $lt: new Types.ObjectId(req.query.before) };
  }
  try {
    const posts = await Post.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit).exec();
    const items = await serializePosts(posts, userId);
    res.json({
      message: "Posts loaded.",
      posts: items,
      nextCursor: posts.length === limit ? posts[posts.length - 1]._id.toString() : null,
    });
  } catch (error) {
    console.error("Post feed loading error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.post("/", async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req, res);
  if (!userId) return;
  if (!isRecord(req.body)) {
    res.status(400).json({ message: "A post body is required." });
    return;
  }
  const allowedFields = new Set(["title", "content", "tags", "visibility", "poll"]);
  if (Object.keys(req.body).some((key) => !allowedFields.has(key))
    || (req.body.title !== undefined && typeof req.body.title !== "string")) {
    res.status(400).json({ message: "The post contains unsupported fields or invalid field types." });
    return;
  }
  const content = typeof req.body.content === "string" ? req.body.content.trim() : "";
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  const visibility = req.body.visibility === undefined ? "public" : req.body.visibility;
  const tags = parseTags(req.body.tags);
  if (!content || content.length > 2800 || title.length > 120 || !tags || !["public", "private"].includes(String(visibility))) {
    res.status(400).json({ message: "Check the post text, title, tags, and visibility." });
    return;
  }
  const poll = req.body.poll === undefined ? undefined : parsePoll(req.body.poll);
  if (req.body.poll !== undefined && !poll) {
    res.status(400).json({ message: "Check the poll question, unique options, and expiry time." });
    return;
  }
  try {
    const authorExists = await User.exists({ _id: userId });
    if (!authorExists) {
      res.status(401).json({ message: "Your account could not be verified." });
      return;
    }
    const post = await Post.create({
      author: new Types.ObjectId(userId),
      title,
      content,
      tags,
      visibility,
      ...(poll ? { poll } : {}),
    });
    const [item] = await serializePosts([post], userId);
    res.status(201).json({ message: "Post published.", post: item });
  } catch (error) {
    console.error("Post creation error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.post("/:id/poll-votes", async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req, res);
  if (!userId) return;
  const { id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id) || !isRecord(req.body) || !Number.isInteger(req.body.optionIndex)) {
    res.status(400).json({ message: "Provide a valid post ID and poll option." });
    return;
  }
  try {
    const post = await Post.findById(id);
    if (!post || (post.visibility === "private" && post.author.toString() !== userId)) {
      res.status(404).json({ message: "Post was not found." });
      return;
    }
    if (!post.poll) {
      res.status(400).json({ message: "This post does not contain a poll." });
      return;
    }
    if (post.poll.endsAt.getTime() <= Date.now()) {
      res.status(410).json({ message: "This poll has ended." });
      return;
    }
    const optionIndex = req.body.optionIndex as number;
    if (optionIndex < 0 || optionIndex >= post.poll.options.length) {
      res.status(400).json({ message: "That poll option does not exist." });
      return;
    }
    try {
      await PollVote.create({ post: post._id, user: new Types.ObjectId(userId), optionIndex });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        res.status(409).json({ message: "You have already voted in this poll." });
        return;
      }
      throw error;
    }
    const [item] = await serializePosts([post], userId);
    res.status(201).json({ message: "Your vote has been recorded.", post: item });
  } catch (error) {
    console.error("Poll vote error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req, res);
  if (!userId) return;
  const { id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ message: "Invalid post identifier." });
    return;
  }
  try {
    const post = await Post.findOne({
      _id: id,
      $or: [{ visibility: "public" }, { author: new Types.ObjectId(userId) }],
    });
    if (!post) {
      res.status(404).json({ message: "Post was not found." });
      return;
    }
    const [item] = await serializePosts([post], userId);
    res.json({ message: "Post loaded.", post: item });
  } catch (error) {
    console.error("Post loading error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.delete("/:id", async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req, res);
  if (!userId) return;
  const { id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ message: "Invalid post identifier." });
    return;
  }

  let session: mongoose.ClientSession | null = null;
  try {
    const transactionSession = await mongoose.startSession();
    session = transactionSession;
    let postFound = false;
    await transactionSession.withTransaction(async () => {
      postFound = false;
      const post = await Post.findOne({ _id: id, author: new Types.ObjectId(userId) }).session(transactionSession);
      if (!post) return;
      postFound = true;
      await PollVote.deleteMany({ post: post._id }, { session: transactionSession });
      await post.deleteOne({ session: transactionSession });
    });
    if (!postFound) {
      res.status(404).json({ message: "Post was not found." });
      return;
    }
    res.json({ message: "Post deleted." });
  } catch (error) {
    console.error("Post deletion error:", error);
    res.status(500).json({ message: "The post could not be deleted. Please try again." });
  } finally {
    await session?.endSession();
  }
});

async function serializePosts(posts: Array<InstanceType<typeof Post>>, userId: string) {
  if (!posts.length) return [];
  const postIds = posts.map((post) => post._id);
  const authorIds = [...new Set(posts.map((post) => post.author.toString()))].map((id) => new Types.ObjectId(id));
  const [authors, votes, ownVotes] = await Promise.all([
    User.find({ _id: { $in: authorIds } }).select("name firstName lastName").lean(),
    PollVote.aggregate<{ _id: { post: Types.ObjectId; optionIndex: number }; count: number }>([
      { $match: { post: { $in: postIds } } },
      { $group: { _id: { post: "$post", optionIndex: "$optionIndex" }, count: { $sum: 1 } } },
    ]),
    PollVote.find({ post: { $in: postIds }, user: new Types.ObjectId(userId) }).select("post optionIndex").lean(),
  ]);
  const authorsById = new Map(authors.map((author) => [author._id.toString(), author]));
  const voteCounts = new Map<string, number>();
  for (const vote of votes) voteCounts.set(`${vote._id.post.toString()}:${vote._id.optionIndex}`, vote.count);
  const ownVotesByPost = new Map(ownVotes.map((vote) => [vote.post.toString(), vote.optionIndex]));

  return posts.map((post) => {
    const author = authorsById.get(post.author.toString());
    const poll: IPoll | undefined = post.poll;
    const pollResult = poll ? {
      question: poll.question,
      options: poll.options.map((text, optionIndex) => ({
        text,
        votes: voteCounts.get(`${post._id.toString()}:${optionIndex}`) || 0,
      })),
      endsAt: poll.endsAt.toISOString(),
      totalVotes: poll.options.reduce((total, _option, optionIndex) =>
        total + (voteCounts.get(`${post._id.toString()}:${optionIndex}`) || 0), 0),
      userVote: ownVotesByPost.get(post._id.toString()) ?? null,
      isExpired: poll.endsAt.getTime() <= Date.now(),
    } : undefined;
    return {
      id: post._id.toString(),
      author: author ? {
        id: author._id.toString(),
        name: author.name,
        firstName: author.firstName || "",
        lastName: author.lastName || "",
      } : { id: post.author.toString(), name: "VYORA member", firstName: "", lastName: "" },
      title: post.title,
      content: post.content,
      tags: post.tags,
      visibility: post.visibility,
      createdAt: post.createdAt.toISOString(),
      ...(pollResult ? { poll: pollResult } : {}),
    };
  });
}

function parsePoll(value: unknown): IPoll | null {
  if (!isRecord(value) || typeof value.question !== "string" || !Array.isArray(value.options)
    || value.options.length < 2 || value.options.length > 6 || typeof value.endsAt !== "string"
    || Object.keys(value).some((key) => !["question", "options", "endsAt"].includes(key))
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value.endsAt)) return null;
  const question = value.question.trim();
  const options = value.options.map((option: unknown) => typeof option === "string" ? option.trim() : "");
  const uniqueOptions = new Set(options.map((option: string) => option.toLocaleLowerCase()));
  const endsAt = new Date(value.endsAt);
  const lifetime = endsAt.getTime() - Date.now();
  if (!question || question.length > 180 || options.some((option: string) => !option || option.length > 80)
    || uniqueOptions.size !== options.length || Number.isNaN(endsAt.getTime())
    || lifetime < 60_000 || lifetime > maxPollLifetimeMs) return null;
  return { question, options, endsAt };
}

function parseTags(value: unknown): string[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 5 || !value.every((tag) =>
    typeof tag === "string" && tag.trim().replace(/^#/, "").length > 0
      && tag.trim().replace(/^#/, "").length <= 24
      && /^[\p{L}\p{N}_-]+$/u.test(tag.trim().replace(/^#/, "")))) return null;
  return [...new Set(value.map((tag: string) => tag.trim().replace(/^#/, "").toLowerCase()))];
}

function authenticatedUserId(req: Request, res: Response): string | null {
  const userId = req.auth?.sub;
  if (!userId || !mongoose.isObjectIdOrHexString(userId)) {
    res.status(401).json({ message: "Your session is invalid. Please sign in again." });
    return null;
  }
  return userId;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export default router;
