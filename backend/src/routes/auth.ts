import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import User from "../models/User";
import { requireAuth, signAuthToken } from "../middleware/auth";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function name(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function department(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").toUpperCase() : "";
}

function publicUser(user: any) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    dept: user.dept,
    role: user.role || "STUDENT",
    createdAt: user.createdAt?.toISOString(),
  };
}

router.post("/signup", async (req: Request, res: Response) => {
  try {
    const fullName = name(req.body.name);
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const dept = department(req.body.dept);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!fullName || !email || !dept || !password) {
      res.status(400).json({ message: "Please fill in all fields." });
      return;
    }
    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ message: "Name must be between 2 and 80 characters." });
      return;
    }
    if (!emailPattern.test(email)) {
      res.status(400).json({ message: "Please enter a valid email address." });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ message: "Password must be between 6 and 128 characters." });
      return;
    }
    if (await User.findOne({ email })) {
      res.status(400).json({ message: "This email is already registered." });
      return;
    }
    const hashedPassword = await Bun.password.hash(password);
    const user = await User.create({ name: fullName, email, dept, password: hashedPassword, role: "STUDENT" });
    res.status(201).json({ message: "Signup successful! You can now login.", user: publicUser(user) });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!email || !password || !emailPattern.test(email)) {
      res.status(400).json({ message: "Please enter a valid email and password." });
      return;
    }
    const user = await User.findOne({ email });
    if (!user || !(await Bun.password.verify(password, user.password))) {
      res.status(401).json({ message: "Invalid email or password." });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ message: "This account is inactive." });
      return;
    }
    res.json({
      message: `Welcome back, ${user.name}!`,
      user: publicUser(user),
      token: signAuthToken(user._id.toString(), user.role),
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.get("/account/:id", requireAuth, async (req: Request, res: Response) => {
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
  } catch (error) {
    console.error("Account loading error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.put("/account", requireAuth, async (req: Request, res: Response) => {
  const id = typeof req.body.id === "string" ? req.body.id : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const dept = department(req.body.dept);
  const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
  if (!mongoose.isObjectIdOrHexString(id) || !email || !dept || !currentPassword) {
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
  if (await User.findOne({ email, _id: { $ne: user._id } })) {
    res.status(409).json({ message: "That email address is already in use." });
    return;
  }
  user.email = email;
  user.dept = dept;
  await user.save();
  res.json({ message: "Your profile has been updated.", user: publicUser(user) });
});

router.delete("/account", requireAuth, async (req: Request, res: Response) => {
  const { id, password } = req.body;
  if (!mongoose.isObjectIdOrHexString(id) || !password) {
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
});

export default router;
