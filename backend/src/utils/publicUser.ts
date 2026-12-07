import type { HydratedDocument } from "mongoose";
import type { IUser } from "../models/User";

export function toPublicUser(user: HydratedDocument<IUser>) {
  const nameParts = String(user.name || "").trim().split(/\s+/);
  return {
    id: user._id.toString(),
    name: user.name,
    firstName: user.firstName || nameParts[0] || "",
    lastName: user.lastName || nameParts.slice(1).join(" "),
    dateOfBirth: user.dateOfBirth?.toISOString().slice(0, 10),
    email: user.email,
    dept: user.dept,
    role: user.role || "STUDENT",
    createdAt: user.createdAt?.toISOString(),
    interests: user.interests || [],
    interestsOnboarded: user.interestsOnboarded !== false,
    profileVisibility: user.profileVisibility || "public",
    showMusicStatus: user.showMusicStatus === true,
    musicStatus: user.musicStatus || "",
    moodStatus: user.moodStatus || "",
  };
}
