import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export type UserRole = "STUDENT" | "FACULTY" | "ADMIN";

export interface AuthPayload {
  sub: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

export function getJwtSecret(): string {
  if (process.env.JWT_SECRET?.trim()) return process.env.JWT_SECRET.trim();
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET is required in production.");
  }
  return "campusflow-development-secret-change-me";
}

export function signAuthToken(userId: string, role: UserRole): string {
  return jwt.sign({ role }, getJwtSecret(), {
    subject: userId,
    expiresIn: "2h",
    issuer: "campusflow",
  });
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({ message: "Authentication is required." });
    return;
  }

  try {
    const payload = jwt.verify(authorization.slice(7), getJwtSecret(), {
      issuer: "campusflow",
    }) as jwt.JwtPayload;

    if (!payload.sub || !["STUDENT", "FACULTY", "ADMIN"].includes(String(payload.role))) {
      res.status(401).json({ message: "Invalid authentication token." });
      return;
    }

    req.auth = { sub: payload.sub, role: payload.role as UserRole };
    next();
  } catch {
    res.status(401).json({ message: "Your session has expired. Please sign in again." });
  }
}

export function requireRoles(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      res.status(403).json({ message: "You are not authorized to perform this action." });
      return;
    }
    next();
  };
}
