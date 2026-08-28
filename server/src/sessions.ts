import type { NextFunction, Request, Response } from "express";
import { db } from "./db.ts";
import { hashSessionToken } from "./auth.ts";
import { config } from "./config.ts";

export interface AuthedUser {
  id: number;
  email: string;
}

export interface SessionUser {
  id: number;
  email: string;
}

export function createSession(userId: number, token: string, expiresAt: Date): void {
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
  ).run(hashSessionToken(token), userId, expiresAt.toISOString());
}

export function deleteSession(token: string): void {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(
    hashSessionToken(token),
  );
}

export function deleteExpiredSessions(): void {
  db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();
}

function readSessionToken(req: Request): string | null {
  const raw = req.cookies?.[config.cookieName];
  if (typeof raw !== "string" || raw.length === 0) {
    return null;
  }
  return raw;
}

export function getSessionUser(token: string): SessionUser | null {
  const row = db
    .prepare(
      `SELECT u.id, u.email
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`,
    )
    .get(hashSessionToken(token)) as
    | { id: number; email: string }
    | undefined;

  return row ?? null;
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const token = readSessionToken(req);
  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  const user = getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: "Session expired" });
    return;
  }

  (req as Request & { user: SessionUser }).user = user;
  next();
}
