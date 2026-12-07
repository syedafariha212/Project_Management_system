import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { INTEREST_OPTIONS, type Interest } from "../constants/interests";
import { requireAuth } from "../middleware/auth";
import User from "../models/User";
import { toPublicUser } from "../utils/publicUser";

const router = Router();

router.use(requireAuth);

router.get("/me/interests", async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req, res);
  if (!userId) return;
  try {
    const user = await User.findById(userId);
    if (!user) {
      res.status(401).json({ message: "Your account could not be verified." });
      return;
    }
    res.json({
      message: "Interests loaded.",
      interests: user.interests || [],
      interestsOnboarded: user.interestsOnboarded !== false,
    });
  } catch (error) {
    console.error("Interest loading error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.put("/me/interests", async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req, res);
  if (!userId) return;
  if (!isRecord(req.body)) {
    res.status(400).json({ message: "Provide an interests list." });
    return;
  }
  const interests = parseInterests(req.body.interests);
  if (!interests) {
    res.status(400).json({ message: `Choose up to 12 interests from the supported list.` });
    return;
  }
  try {
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { interests, interestsOnboarded: true } },
      { new: true, runValidators: true },
    );
    if (!user) {
      res.status(401).json({ message: "Your account could not be verified." });
      return;
    }
    res.json({ message: "Your interests have been saved.", user: toPublicUser(user) });
  } catch (error) {
    console.error("Interest update error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.put("/me/profile-status", async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req, res);
  if (!userId) return;
  if (!isRecord(req.body)) {
    res.status(400).json({ message: "Provide profile status settings." });
    return;
  }
  const allowedFields = new Set(["profileVisibility", "showMusicStatus", "musicStatus", "moodStatus"]);
  const keys = Object.keys(req.body);
  if (!keys.length || keys.some((key) => !allowedFields.has(key))) {
    res.status(400).json({ message: "Submit only profile visibility and status fields." });
    return;
  }

  const updates: Record<string, unknown> = {};
  if ("profileVisibility" in req.body) {
    const visibility = req.body.profileVisibility;
    if (visibility !== "public" && visibility !== "private") {
      res.status(400).json({ message: "Profile visibility must be public or private." });
      return;
    }
    updates.profileVisibility = visibility;
  }
  if ("showMusicStatus" in req.body) {
    if (typeof req.body.showMusicStatus !== "boolean") {
      res.status(400).json({ message: "Music visibility must be enabled or disabled." });
      return;
    }
    updates.showMusicStatus = req.body.showMusicStatus;
  }
  for (const [field, maximum] of [["musicStatus", 140], ["moodStatus", 80]] as const) {
    if (field in req.body) {
      if (typeof req.body[field] !== "string" || req.body[field].trim().length > maximum) {
        res.status(400).json({ message: `${field === "musicStatus" ? "Listening note" : "Mood"} must be ${maximum} characters or fewer.` });
        return;
      }
      updates[field] = req.body[field].trim();
    }
  }

  try {
    const user = await User.findByIdAndUpdate(userId, { $set: updates }, { new: true, runValidators: true });
    if (!user) {
      res.status(401).json({ message: "Your account could not be verified." });
      return;
    }
    res.json({ message: "Your profile status has been updated.", user: toPublicUser(user) });
  } catch (error) {
    console.error("Profile status update error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.get("/profile/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id)) {
    res.status(400).json({ message: "Invalid profile identifier." });
    return;
  }
  try {
    const user = await User.findById(id).select(
      "name firstName lastName interests profileVisibility showMusicStatus musicStatus moodStatus createdAt",
    );
    if (!user) {
      res.status(404).json({ message: "Profile was not found." });
      return;
    }
    const isOwner = req.auth?.sub === id;
    if (!isOwner && user.profileVisibility === "private") {
      res.status(404).json({ message: "Profile was not found." });
      return;
    }
    res.json({
      message: "Profile loaded.",
      profile: {
        id: user._id.toString(),
        name: user.name,
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        interests: user.interests || [],
        createdAt: user.createdAt?.toISOString(),
        ...(isOwner || user.showMusicStatus ? { musicStatus: user.musicStatus || "" } : {}),
        moodStatus: user.moodStatus || "",
      },
    });
  } catch (error) {
    console.error("Public profile loading error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

function authenticatedUserId(req: Request, res: Response): string | null {
  const userId = req.auth?.sub;
  if (!userId || !mongoose.isObjectIdOrHexString(userId)) {
    res.status(401).json({ message: "Your session is invalid. Please sign in again." });
    return null;
  }
  return userId;
}

function parseInterests(value: unknown): Interest[] | null {
  if (!Array.isArray(value) || value.length > 12) return null;
  if (!value.every((item): item is Interest =>
    typeof item === "string" && INTEREST_OPTIONS.includes(item as Interest))) return null;
  return [...new Set(value)];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default router;
