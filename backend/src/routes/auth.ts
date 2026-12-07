import { Router, type Request, type Response } from "express";
import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import User from "../models/User";
import { requireAuth, signAuthToken } from "../middleware/auth";
import { toPublicUser } from "../utils/publicUser";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function name(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function department(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").toUpperCase() : "";
}

function dateOfBirth(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return null;
  if (value < "1900-01-01" || parsed.getTime() > Date.now()) return null;
  return parsed;
}

function passwordResetConfiguration(): { apiKey: string; from: string; frontendOrigin: string } | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  const frontendUrl = process.env.FRONTEND_URL?.trim();
  if (!apiKey || !from || !frontendUrl) return null;
  try {
    const url = new URL(frontendUrl);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") return null;
    return { apiKey, from, frontendOrigin: url.origin };
  } catch {
    return null;
  }
}

router.post("/signup", async (req: Request, res: Response) => {
  try {
    const usesPersonalFields = req.body.firstName !== undefined || req.body.lastName !== undefined
      || req.body.dateOfBirth !== undefined;
    const firstName = name(req.body.firstName);
    const lastName = name(req.body.lastName);
    const fullName = usesPersonalFields ? `${firstName} ${lastName}`.trim() : name(req.body.name);
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const dept = usesPersonalFields ? "GENERAL" : department(req.body.dept);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const birthDate = usesPersonalFields ? dateOfBirth(req.body.dateOfBirth) : null;
    if (!fullName || !email || !dept || !password) {
      res.status(400).json({ message: "Please fill in all required fields." });
      return;
    }
    if (usesPersonalFields && (!firstName || !lastName || firstName.length > 50 || lastName.length > 50)) {
      res.status(400).json({ message: "First and last names must each be between 1 and 50 characters." });
      return;
    }
    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ message: "Combined first and last names must be between 2 and 80 characters." });
      return;
    }
    if (usesPersonalFields && !birthDate) {
      res.status(400).json({ message: "Please enter a valid date of birth that is not in the future." });
      return;
    }
    if (!emailPattern.test(email)) {
      res.status(400).json({ message: "Please enter a valid email address." });
      return;
    }
    if (password.length < (usesPersonalFields ? 8 : 6) || password.length > 128) {
      res.status(400).json({ message: `Password must be between ${usesPersonalFields ? 8 : 6} and 128 characters.` });
      return;
    }
    if (await User.findOne({ email })) {
      res.status(400).json({ message: "This email is already registered." });
      return;
    }
    const hashedPassword = await Bun.password.hash(password);
    const user = await User.create({
      name: fullName,
      ...(usesPersonalFields ? { firstName, lastName, dateOfBirth: birthDate } : {}),
      email,
      dept,
      password: hashedPassword,
      role: "STUDENT",
      interestsOnboarded: !usesPersonalFields,
    });
    res.status(201).json({ message: "Signup successful! You can now login.", user: toPublicUser(user) });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.post("/forgot-password", async (req: Request, res: Response) => {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!emailPattern.test(email)) {
    res.status(400).json({ message: "Please enter a valid email address." });
    return;
  }
  const configuration = passwordResetConfiguration();
  if (!configuration) {
    res.status(503).json({ message: "Password reset email is not configured. Set RESEND_API_KEY, EMAIL_FROM, and FRONTEND_URL on the server." });
    return;
  }

  let issuedToken: { userId: string; hash: string } | null = null;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      res.json({ message: "If an account exists for that email, a reset link has been sent." });
      return;
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    user.passwordResetTokenHash = tokenHash;
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    issuedToken = { userId: user._id.toString(), hash: tokenHash };

    const resetUrl = `${configuration.frontendOrigin}/reset-password?token=${encodeURIComponent(token)}`;
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${configuration.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: configuration.from,
        to: [email],
        subject: "Reset your VYORA password",
        text: `Use this one-time link within 30 minutes to reset your VYORA password: ${resetUrl}`,
        html: `<p>Use this one-time link within 30 minutes to reset your VYORA password:</p><p><a href="${resetUrl}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p>`,
      }),
    });
    if (!emailResponse.ok) {
      await User.updateOne(
        { _id: user._id, passwordResetTokenHash: tokenHash },
        { $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 } },
      );
      console.error("Password reset email provider returned HTTP", emailResponse.status);
      res.status(502).json({ message: "The reset email could not be sent. Please try again later." });
      return;
    }
    res.json({ message: "If an account exists for that email, a reset link has been sent." });
  } catch (error) {
    if (issuedToken) {
      await User.updateOne(
        { _id: issuedToken.userId, passwordResetTokenHash: issuedToken.hash },
        { $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 } },
      );
    }
    console.error("Password reset request error:", error instanceof Error ? error.message : "Unknown error.");
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

router.post("/reset-password", async (req: Request, res: Response) => {
  const token = typeof req.body.token === "string" ? req.body.token : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!token || token.length > 128 || password.length < 8 || password.length > 128) {
    res.status(400).json({ message: "The reset link or new password is invalid." });
    return;
  }
  try {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const hashedPassword = await Bun.password.hash(password);
    const user = await User.findOneAndUpdate(
      { passwordResetTokenHash: tokenHash, passwordResetExpires: { $gt: new Date() } },
      {
        $set: { password: hashedPassword },
        $unset: { passwordResetTokenHash: 1, passwordResetExpires: 1 },
      },
      { new: true },
    );
    if (!user) {
      res.status(400).json({ message: "This reset link is invalid, expired, or already used." });
      return;
    }
    res.json({ message: "Your password has been updated. Sign in with your new password." });
  } catch (error) {
    console.error("Password reset completion error:", error instanceof Error ? error.message : "Unknown error.");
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
      user: toPublicUser(user),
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
    res.json({ message: "Account loaded.", user: toPublicUser(user) });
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
  const hasNameFields = req.body.firstName !== undefined || req.body.lastName !== undefined;
  const firstName = name(req.body.firstName);
  const lastName = name(req.body.lastName);
  if (!mongoose.isObjectIdOrHexString(id) || !currentPassword || (!email && !dept && !hasNameFields && req.body.dateOfBirth === undefined)) {
    res.status(400).json({ message: "Please enter your account details and current password." });
    return;
  }
  if (req.auth?.sub !== id) {
    res.status(403).json({ message: "You are not authorized to modify this account." });
    return;
  }
  if (email && !emailPattern.test(email)) {
    res.status(400).json({ message: "Please enter a valid email address." });
    return;
  }
  if (hasNameFields && (!firstName || !lastName || firstName.length > 50 || lastName.length > 50)) {
    res.status(400).json({ message: "First and last names must each be between 1 and 50 characters." });
    return;
  }
  if (hasNameFields && `${firstName} ${lastName}`.length > 80) {
    res.status(400).json({ message: "Combined first and last names cannot exceed 80 characters." });
    return;
  }
  const birthDate = req.body.dateOfBirth === undefined || req.body.dateOfBirth === "" ? undefined : dateOfBirth(req.body.dateOfBirth);
  if (req.body.dateOfBirth !== undefined && req.body.dateOfBirth !== "" && !birthDate) {
    res.status(400).json({ message: "Please enter a valid date of birth that is not in the future." });
    return;
  }
  const user = await User.findById(id);
  if (!user || !(await Bun.password.verify(currentPassword, user.password))) {
    res.status(401).json({ message: "Invalid account details." });
    return;
  }
  if (email && await User.findOne({ email, _id: { $ne: user._id } })) {
    res.status(409).json({ message: "That email address is already in use." });
    return;
  }
  if (email) user.email = email;
  if (dept) user.dept = dept;
  if (hasNameFields) {
    user.firstName = firstName;
    user.lastName = lastName;
    user.name = `${firstName} ${lastName}`;
  }
  if (req.body.dateOfBirth !== undefined) user.dateOfBirth = birthDate;
  await user.save();
  res.json({ message: "Your profile has been updated.", user: toPublicUser(user) });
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
