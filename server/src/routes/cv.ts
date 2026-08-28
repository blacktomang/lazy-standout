import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { Router } from "express";
import multer from "multer";
import { requireAuth, type SessionUser } from "../sessions.ts";
import * as service from "../services/cv.ts";
import { config } from "../config.ts";
import { recordActivity } from "../activity.ts";

export const cvRouter = Router();

function userId(req: unknown): number {
  return (req as { user: SessionUser }).user.id;
}

fs.mkdirSync(config.uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({ storage });

cvRouter.use(requireAuth);

cvRouter.get("/", (req, res) => {
  res.json(service.getCv(userId(req)) ?? service.ensureCv(userId(req)));
});

cvRouter.put("/", (req, res) => {
  const content = String(req.body?.content ?? "");
  const cv = service.saveCv(userId(req), content);
  recordActivity(userId(req), "human", "save_cv", "Updated the master CV");
  res.json(cv);
});

cvRouter.get("/versions", (req, res) => {
  res.json(service.listCvVersions(userId(req)));
});

cvRouter.get("/proposals", (req, res) => {
  res.json(service.listPendingCvProposals(userId(req)));
});

cvRouter.post("/proposals/:id/accept", (req, res) => {
  const proposal = service.resolveCvProposal(
    userId(req),
    Number(req.params.id),
    true,
  );
  if (!proposal) {
    res.status(404).json({ error: "Proposal not found or already resolved" });
    return;
  }
  recordActivity(userId(req), "human", "accept_cv_edit", "Accepted a master CV edit");
  res.json(proposal);
});

cvRouter.post("/proposals/:id/reject", (req, res) => {
  const proposal = service.resolveCvProposal(
    userId(req),
    Number(req.params.id),
    false,
  );
  if (!proposal) {
    res.status(404).json({ error: "Proposal not found or already resolved" });
    return;
  }
  recordActivity(userId(req), "human", "reject_cv_edit", "Rejected a master CV edit");
  res.json(proposal);
});

cvRouter.get("/attachments", (req, res) => {
  res.json(service.listCvAttachments(userId(req)));
});

cvRouter.post("/attachments", upload.single("file"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "A file is required" });
    return;
  }
  const attachment = service.addCvAttachment(
    userId(req),
    req.file.originalname,
    req.file.mimetype,
    req.file.path,
    req.file.size,
  );
  recordActivity(userId(req), "human", "upload_cv_attachment", `Uploaded ${req.file.originalname}`);
  res.status(201).json(attachment);
});
