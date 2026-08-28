import path from "node:path";
import process from "node:process";

const isProduction = process.env.NODE_ENV === "production";

export const config = {
  isProduction,
  port: Number(process.env.PORT ?? 3000),
  databasePath:
    process.env.DATABASE_PATH ??
    path.join(process.cwd(), "server", "data", "resumemate.db"),
  uploadsDir:
    process.env.UPLOADS_DIR ??
    path.join(process.cwd(), "server", "uploads"),
  sessionSecret:
    process.env.SESSION_SECRET ?? "resumemate-dev-secret-change-me",
  cookieName: "resumemate_session",
  cookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
};
