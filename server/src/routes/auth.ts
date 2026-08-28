import { Router, type Response } from "express";
import { db } from "../db.ts";
import {
  generateSessionToken,
  hashPassword,
  verifyPassword,
} from "../auth.ts";
import {
  createSession,
  deleteSession,
  requireAuth,
  type SessionUser,
} from "../sessions.ts";
import { config } from "../config.ts";
import { ensureCv } from "../services/cv.ts";

export const authRouter = Router();

function setSessionCookie(res: Response, token: string): void {
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProduction,
    maxAge: config.cookieMaxAgeMs,
    path: "/",
  });
}

authRouter.post("/signup", (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  if (!email.includes("@") || password.length < 8) {
    res.status(400).json({ error: "Email and a password of at least 8 characters are required" });
    return;
  }

  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(email);
  if (existing) {
    res.status(409).json({ error: "An account with that email already exists" });
    return;
  }

  const result = db
    .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
    .run(email, hashPassword(password));
  const userId = Number(result.lastInsertRowid);

  ensureCv(userId);
  const token = generateSessionToken();
  createSession(userId, token, new Date(Date.now() + config.cookieMaxAgeMs));
  setSessionCookie(res, token);

  res.status(201).json({ id: userId, email, createdAt: new Date().toISOString() });
});

authRouter.post("/login", (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  const row = db
    .prepare("SELECT id, email, password_hash, created_at FROM users WHERE email = ?")
    .get(email) as
    | { id: number; email: string; password_hash: string; created_at: string }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = generateSessionToken();
  createSession(row.id, token, new Date(Date.now() + config.cookieMaxAgeMs));
  setSessionCookie(res, token);

  res.json({ id: row.id, email: row.email, createdAt: row.created_at });
});

authRouter.post("/logout", (req, res) => {
  const raw = req.cookies?.[config.cookieName];
  if (typeof raw === "string") {
    deleteSession(raw);
  }
  res.clearCookie(config.cookieName, { path: "/" });
  res.status(204).end();
});

authRouter.get("/me", requireAuth, (req, res) => {
  const user = (req as unknown as { user: SessionUser }).user;
  res.json(user);
});
