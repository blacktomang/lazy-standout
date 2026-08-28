import { db } from "./db.ts";
import { broadcast } from "./events.ts";
import type { ActivityEvent } from "@resumemate/shared";

type Actor = "human" | "agent";

export function recordActivity(
  userId: number,
  actor: Actor,
  toolName: string,
  summary: string,
): ActivityEvent {
  const result = db
    .prepare(
      "INSERT INTO activity_log (user_id, actor, tool_name, summary) VALUES (?, ?, ?, ?)",
    )
    .run(userId, actor, toolName, summary);

  const event: ActivityEvent = {
    id: Number(result.lastInsertRowid),
    userId,
    actor,
    toolName,
    summary,
    createdAt: new Date().toISOString(),
  };

  broadcast(userId, "activity", event);
  broadcast(userId, "data-changed", { at: Date.now() });

  return event;
}
