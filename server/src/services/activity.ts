import { db } from "../db.ts";
import type { ActivityEvent } from "@resumemate/shared";

export function listActivity(userId: number, limit = 100): ActivityEvent[] {
  const rows = db
    .prepare(
      `SELECT id, user_id, actor, tool_name, summary, created_at
       FROM activity_log
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT ?`,
    )
    .all(userId, limit) as {
    id: number;
    user_id: number;
    actor: "human" | "agent";
    tool_name: string;
    summary: string;
    created_at: string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    actor: row.actor,
    toolName: row.tool_name,
    summary: row.summary,
    createdAt: row.created_at,
  }));
}
