import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cookieParser from "cookie-parser";
import { config } from "./config.ts";
import { authRouter } from "./routes/auth.ts";
import { applicationsRouter } from "./routes/applications.ts";
import { cvRouter } from "./routes/cv.ts";
import { toolsRouter } from "./routes/tools.ts";
import { requireAuth, type SessionUser } from "./sessions.ts";
import { addClient, removeClient } from "./events.ts";

const app = express();

app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/applications", applicationsRouter);
app.use("/api/cv", cvRouter);
app.use("/api/tools", toolsRouter);

app.get("/api/events", requireAuth, (req, res) => {
  const user = (req as express.Request & { user: SessionUser }).user;

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(": connected\n\n");

  addClient(user.id, res);

  const heartbeat = setInterval(() => {
    res.write(": heartbeat\n\n");
  }, 15_000);

  req.on("close", () => {
    clearInterval(heartbeat);
    removeClient(user.id, res);
  });
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDist = path.join(__dirname, "..", "..", "web", "dist");

if (config.isProduction && fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(webDist, "index.html"));
  });
}

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  },
);

app.listen(config.port, () => {
  console.log(`ResumeMate server listening on http://localhost:${config.port}`);
});
