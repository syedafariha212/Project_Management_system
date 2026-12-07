import mongoose, { Schema } from "mongoose";
import { INTEREST_OPTIONS, type Interest } from "../constants/interests";

export interface IUser {
  name: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: Date;
  phone?: string;
  interests: Interest[];
  interestsOnboarded: boolean;
  profileVisibility: "public" | "private";
  showMusicStatus: boolean;
  musicStatus?: string;
  moodStatus?: string;
  email: string;
  dept: string;
  password: string;
  passwordResetTokenHash?: string;
  passwordResetExpires?: Date;
  role: "STUDENT" | "FACULTY" | "ADMIN";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    firstName: { type: String, trim: true, maxlength: 50 },
    lastName: { type: String, trim: true, maxlength: 50 },
    dateOfBirth: { type: Date },
    phone: { type: String, trim: true, maxlength: 16 },
    interests: { type: [{ type: String, enum: INTEREST_OPTIONS }], default: [] },
    interestsOnboarded: { type: Boolean, default: true },
    profileVisibility: { type: String, enum: ["public", "private"], default: "public" },
    showMusicStatus: { type: Boolean, default: false },
    musicStatus: { type: String, trim: true, maxlength: 140 },
    moodStatus: { type: String, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    dept: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    password: { type: String, required: true },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    role: { type: String, enum: ["STUDENT", "FACULTY", "ADMIN"], default: "STUDENT" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.index({ interests: 1 });

export default mongoose.models.User || mongoose.model<IUser>("User", userSchema);
