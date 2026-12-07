import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { requireAuth } from "../middleware/auth";
import Post from "../models/Post";
import User from "../models/User";

const router = Router();
const resultLimit = 6;

router.use(requireAuth);

router.get("/", async (req: Request, res: Response) => {
  const userId = req.auth?.sub;
  const rawQuery = req.query.q;
  if (!userId || !mongoose.isObjectIdOrHexString(userId)) {
    res.status(401).json({ message: "Your session is invalid. Please sign in again." });
    return;
  }
  if (typeof rawQuery !== "string" || rawQuery.trim().length < 2 || rawQuery.trim().length > 80) {
    res.status(400).json({ message: "Search must contain between 2 and 80 characters." });
    return;
  }

  const query = rawQuery.trim().replace(/^#/, "");
  const matcher = new RegExp(escapeRegExp(query), "i");
  try {
    const [people, posts, tags] = await Promise.all([
      User.find({
        isActive: { $ne: false },
        profileVisibility: { $ne: "private" },
        $or: [{ name: matcher }, { firstName: matcher }, { lastName: matcher }],
      })
        .select("name firstName lastName")
        .limit(resultLimit)
        .lean(),
      Post.find({
        visibility: "public",
        $or: [{ title: matcher }, { content: matcher }, { tags: matcher }],
      })
        .sort({ createdAt: -1, _id: -1 })
        .limit(resultLimit)
        .select("author title content tags createdAt")
        .lean(),
      Post.distinct("tags", { visibility: "public", tags: matcher }),
    ]);

    const authors = await User.find({
      _id: { $in: [...new Set(posts.map((post) => post.author.toString()))] },
    })
      .select("name")
      .lean();
    const authorNames = new Map(authors.map((author) => [author._id.toString(), author.name]));

    res.json({
      message: "Search results loaded.",
      results: {
        people: people.map((person) => ({
          id: person._id.toString(),
          name: [person.firstName, person.lastName].filter(Boolean).join(" ") || person.name,
        })),
        posts: posts.map((post) => ({
          id: post._id.toString(),
          title: post.title,
          excerpt: post.content.slice(0, 220),
          tags: post.tags,
          authorName: authorNames.get(post.author.toString()) || "VYORA member",
          createdAt: post.createdAt.toISOString(),
        })),
        hashtags: tags.slice(0, resultLimit),
      },
    });
  } catch (error) {
    console.error("Global search error:", error);
    res.status(500).json({ message: "Search is temporarily unavailable. Please try again." });
  }
});

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default router;
