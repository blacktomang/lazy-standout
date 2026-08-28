import { Router } from "express";
import { requireAuth, type SessionUser } from "../sessions.ts";
import { toolDefinitions, type ToolDefinition } from "../tools/index.ts";
import { handleTool } from "../tools/handlers.ts";
import type { ToolName } from "@resumemate/shared";

export const toolsRouter = Router();

function userId(req: unknown): number {
  return (req as { user: SessionUser }).user.id;
}

toolsRouter.use(requireAuth);

toolsRouter.get("/", (_req, res) => {
  res.json(toolDefinitions);
});

toolsRouter.post("/:toolName", async (req, res) => {
  const toolName = req.params.toolName as ToolName;
  const definition = toolDefinitions.find((tool) => tool.name === toolName);
  if (!definition) {
    res.status(404).json({ error: `Unknown tool: ${toolName}` });
    return;
  }

  try {
    const result = await handleTool(userId(req), toolName, req.body ?? {});
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tool execution failed";
    res.status(400).json({ error: message });
  }
});

export type { ToolDefinition };
