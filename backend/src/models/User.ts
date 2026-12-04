import mongoose, { Schema } from "mongoose";

export interface IUser {
  name: string;
  email: string;
  dept: string;
  password: string;
  role: "STUDENT" | "FACULTY" | "ADMIN";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    dept: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    password: { type: String, required: true },
    role: { type: String, enum: ["STUDENT", "FACULTY", "ADMIN"], default: "STUDENT" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model<IUser>("User", userSchema);
