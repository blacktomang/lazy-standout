import { Router } from "express";
import { requireAuth, type SessionUser } from "../sessions.ts";
import * as service from "../services/applications.ts";
import { recordActivity } from "../activity.ts";
import { listActivity } from "../services/activity.ts";

export const applicationsRouter = Router();

function userId(req: unknown): number {
  return (req as { user: SessionUser }).user.id;
}

applicationsRouter.use(requireAuth);

applicationsRouter.get("/activity/log", (req, res) => {
  res.json(listActivity(userId(req)));
});

applicationsRouter.get("/", (req, res) => {
  res.json(
    service.listApplications(userId(req), {
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      company: typeof req.query.company === "string" ? req.query.company : undefined,
      tag: typeof req.query.tag === "string" ? req.query.tag : undefined,
    }),
  );
});

applicationsRouter.get("/:id", (req, res) => {
  const application = service.getApplication(userId(req), Number(req.params.id));
  if (!application) {
    res.status(404).json({ error: "Application not found" });
    return;
  }
  res.json(application);
});

applicationsRouter.post("/", (req, res) => {
  const body = req.body ?? {};
  const jdText = typeof body.jdText === "string" ? body.jdText.trim() : "";
  if (!jdText) {
    res.status(400).json({ error: "jdText is required" });
    return;
  }
  const application = service.createApplication(userId(req), {
    jobUrl: body.jobUrl,
    source: body.source,
    company: body.company ?? "",
    role: body.role ?? "",
    jdText,
    jdResponsibilities: body.jdResponsibilities,
    jdRequirements: body.jdRequirements,
    status: body.status,
    tags: body.tags,
  });
  recordActivity(userId(req), "human", "save_application", `Saved ${application.company} — ${application.role}`);
  res.status(201).json(application);
});

applicationsRouter.patch("/:id", (req, res) => {
  const application = service.updateApplication(
    userId(req),
    Number(req.params.id),
    req.body ?? {},
  );
  if (!application) {
    res.status(404).json({ error: "Application not found" });
    return;
  }
  recordActivity(userId(req), "human", "update_application", `Updated ${application.company} — ${application.role}`);
  res.json(application);
});

applicationsRouter.delete("/:id", (req, res) => {
  const ok = service.deleteApplication(userId(req), Number(req.params.id));
  if (!ok) {
    res.status(404).json({ error: "Application not found" });
    return;
  }
  recordActivity(userId(req), "human", "delete_application", `Deleted application ${req.params.id}`);
  res.status(204).end();
});
