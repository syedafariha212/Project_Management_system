// ------------------------------------------------------------
// routes/auth.ts
// Contains the two API routes:
//   POST /api/signup  -> create a new user
//   POST /api/login   -> check email + password
// ------------------------------------------------------------

import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import User from "../models/User";
import { requireAuth, signAuthToken } from "../middleware/auth";
import type {
  ApiResponse,
  LoginBody,
  PublicUser,
  SignupBody,
  UpdateAccountBody,
} from "../shared/types";

const router = Router();

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeName(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function normalizeDepartment(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").toUpperCase() : "";
}

function publicUser(user: {
  _id: { toString(): string };
  name: string;
  email: string;
  dept: string;
  role?: "STUDENT" | "FACULTY" | "ADMIN";
  createdAt?: Date;
}): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    dept: user.dept,
    role: user.role || "STUDENT",
    createdAt: user.createdAt?.toISOString(),
  };
}

// Request<{}, ApiResponse, SignupBody> means:
//   {}          -> no URL params
//   ApiResponse -> the type of data we send back
//   SignupBody  -> the type of data in req.body
// Now TypeScript knows req.body.name exists, and checks what we send in res.json()

// ===================== SIGNUP =====================
router.post(
  "/signup",
  async (req: Request<{}, ApiResponse, Partial<SignupBody>>, res: Response<ApiResponse>) => {
    try {
      // Partial<> = fields might be missing, because the browser could send anything
      const name = normalizeName(req.body.name);
      const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const dept = normalizeDepartment(req.body.dept);
      const password = typeof req.body.password === "string" ? req.body.password : "";

      // 1. Check that all fields are filled
      if (!name || !email || !dept || !password) {
        res.status(400).json({ message: "Please fill in all fields." });
        return;
      }
      if (name.length < 2 || name.length > 80) {
        res.status(400).json({ message: "Name must be between 2 and 80 characters." });
        return;
      }
      if (!emailPattern.test(email)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }
      if (password.length > 128) {
        res.status(400).json({ message: "Password must be 128 characters or fewer." });
        return;
      }

      // 2. Check if the email is already registered
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        res.status(400).json({ message: "This email is already registered. Please login." });
        return;
      }

      // 3. Hash (scramble) the password before saving it
      //    Bun.password is built into Bun - it uses the strong "argon2" algorithm
      const hashedPassword = await Bun.password.hash(password);

      // 4. Save the new user in MongoDB
      const user = await User.create({ name, email, dept, password: hashedPassword });

      // 5. Send a success reply (never send the password back!)
      res.status(201).json({
        message: "Signup successful! You can now login.",
        user: publicUser(user),
      });
    } catch (err) {
      console.error("Signup error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== LOGIN =====================
router.post(
  "/login",
  async (req: Request<{}, ApiResponse, Partial<LoginBody>>, res: Response<ApiResponse>) => {
    try {
      const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const password = typeof req.body.password === "string" ? req.body.password : "";

      // 1. Check that both fields are filled
      if (!email || !password) {
        res.status(400).json({ message: "Please enter email and password." });
        return;
      }
      if (!emailPattern.test(email)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }

      // 2. Find the user by email
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 3. Compare the typed password with the saved hash
      const isMatch = await Bun.password.verify(password, user.password);
      if (!isMatch) {
        res.status(401).json({ message: "Invalid email or password." });
        return;
      }

      // 4. Success!
      if (!user.isActive) {
        res.status(403).json({ message: "This account is inactive." });
        return;
      }

      const token = signAuthToken(user._id.toString(), user.role);
      res.json({
        message: `Welcome back, ${user.name}!`,
        user: publicUser(user),
        token,
      });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== LOAD ACCOUNT =====================
router.get(
  "/account/:id",
  requireAuth,
  async (req: Request<{ id: string }>, res: Response<ApiResponse>) => {
    try {
      const { id } = req.params;
      if (!mongoose.isObjectIdOrHexString(id)) {
        res.status(400).json({ message: "Invalid account identifier." });
        return;
      }
      if (req.auth?.sub !== id) {
        res.status(403).json({ message: "You are not authorized to view this account." });
        return;
      }

      const user = await User.findById(id);
      if (!user) {
        res.status(404).json({ message: "Account was not found." });
        return;
      }

      res.json({ message: "Account loaded.", user: publicUser(user) });
    } catch (err) {
      console.error("Account loading error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== DELETE ACCOUNT =====================
router.delete(
  "/account",
  requireAuth,
  async (
    req: Request<{}, ApiResponse, { id?: string; password?: string }>,
    res: Response<ApiResponse>
  ) => {
    try {
      const { id, password } = req.body;

      if (!id || !password || !mongoose.isObjectIdOrHexString(id)) {
        res.status(400).json({ message: "A valid user ID and password are required." });
        return;
      }
      if (req.auth?.sub !== id) {
        res.status(403).json({ message: "You are not authorized to modify this account." });
        return;
      }

      const user = await User.findById(id);
      if (!user || !(await Bun.password.verify(password, user.password))) {
        res.status(401).json({ message: "Invalid account details." });
        return;
      }

      await User.deleteOne({ _id: user._id });
      res.json({ message: "Your account has been deleted." });
    } catch (err) {
      console.error("Account deletion error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

// ===================== UPDATE ACCOUNT =====================
router.put(
  "/account",
  requireAuth,
  async (
    req: Request<{}, ApiResponse, Partial<UpdateAccountBody>>,
    res: Response<ApiResponse>
  ) => {
    try {
      const id = typeof req.body.id === "string" ? req.body.id : "";
      const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
      const dept = normalizeDepartment(req.body.dept);
      const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";

      if (
        !id ||
        !mongoose.isObjectIdOrHexString(id) ||
        !email ||
        !dept ||
        !currentPassword
      ) {
        res.status(400).json({ message: "Please enter your email, department, and current password." });
        return;
      }
      if (req.auth?.sub !== id) {
        res.status(403).json({ message: "You are not authorized to modify this account." });
        return;
      }
      if (!emailPattern.test(email)) {
        res.status(400).json({ message: "Please enter a valid email address." });
        return;
      }

      const user = await User.findById(id);
      if (!user || !(await Bun.password.verify(currentPassword, user.password))) {
        res.status(401).json({ message: "Invalid account details." });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existingUser = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (existingUser) {
        res.status(409).json({ message: "That email address is already in use." });
        return;
      }

      user.email = normalizedEmail;
      user.dept = dept;
      await user.save();

      res.json({
        message: "Your profile has been updated.",
        user: publicUser(user),
      });
    } catch (err) {
      if (err instanceof Error && "code" in err && err.code === 11000) {
        res.status(409).json({ message: "That email address is already in use." });
        return;
      }

      console.error("Profile update error:", err);
      res.status(500).json({ message: "Something went wrong. Please try again." });
    }
  }
);

export default router;
