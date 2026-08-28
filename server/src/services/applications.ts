import { db } from "../db.ts";
import type {
  Application,
  ApplicationSummary,
  PipelineStage,
} from "@resumemate/shared";

interface ApplicationRow {
  id: number;
  user_id: number;
  job_url: string;
  source: string;
  company: string;
  role: string;
  jd_text: string;
  jd_responsibilities: string;
  jd_requirements: string;
  status: PipelineStage;
  match_score: number | null;
  match_notes: string | null;
  gap_analysis: string | null;
  tailored_cv: string | null;
  cover_letter: string | null;
  interview_prep: string | null;
  connect_status: Application["connectStatus"];
  recruiter_notes: string | null;
  interview_stage: Application["interviewStage"];
  interview_notes: string | null;
  rejection_reason: string | null;
  learnings: string | null;
  created_at: string;
  updated_at: string;
}

interface ApplicationSummaryRow {
  id: number;
  company: string;
  role: string;
  status: PipelineStage;
  match_score: number | null;
  updated_at: string;
}

function parseJsonArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function tagsForApplication(applicationId: number): string[] {
  const rows = db
    .prepare(
      `SELECT t.name
       FROM tags t
       JOIN application_tags at ON at.tag_id = t.id
       WHERE at.application_id = ?
       ORDER BY t.name`,
    )
    .all(applicationId) as { name: string }[];
  return rows.map((row) => row.name);
}

function mapApplication(row: ApplicationRow): Application {
  return {
    id: row.id,
    userId: row.user_id,
    jobUrl: row.job_url,
    source: row.source,
    company: row.company,
    role: row.role,
    jdText: row.jd_text,
    jdResponsibilities: parseJsonArray(row.jd_responsibilities),
    jdRequirements: parseJsonArray(row.jd_requirements),
    status: row.status,
    matchScore: row.match_score,
    matchNotes: row.match_notes,
    gapAnalysis: row.gap_analysis,
    tailoredCv: row.tailored_cv,
    coverLetter: row.cover_letter,
    interviewPrep: row.interview_prep,
    connectStatus: row.connect_status,
    recruiterNotes: row.recruiter_notes,
    interviewStage: row.interview_stage,
    interviewNotes: row.interview_notes,
    rejectionReason: row.rejection_reason,
    learnings: row.learnings,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags: tagsForApplication(row.id),
  };
}

export interface SaveApplicationInput {
  jobUrl?: string;
  source?: string;
  company: string;
  role: string;
  jdText?: string;
  jdResponsibilities?: string[];
  jdRequirements?: string[];
  status?: PipelineStage;
  tags?: string[];
}

export function createApplication(
  userId: number,
  input: SaveApplicationInput,
): Application {
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO applications (
        user_id, job_url, source, company, role, jd_text,
        jd_responsibilities, jd_requirements, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      userId,
      input.jobUrl ?? "",
      input.source ?? "",
      input.company,
      input.role,
      input.jdText ?? "",
      JSON.stringify(input.jdResponsibilities ?? []),
      JSON.stringify(input.jdRequirements ?? []),
      input.status ?? "saved",
      now,
      now,
    );

  const applicationId = Number(result.lastInsertRowid);
  if (input.tags?.length) {
    setApplicationTags(userId, applicationId, input.tags);
  }

  return getApplication(userId, applicationId)!;
}

export function getApplication(
  userId: number,
  applicationId: number,
): Application | null {
  const row = db
    .prepare("SELECT * FROM applications WHERE id = ? AND user_id = ?")
    .get(applicationId, userId) as ApplicationRow | undefined;
  return row ? mapApplication(row) : null;
}

export function listApplications(
  userId: number,
  filter: { status?: string; company?: string; tag?: string } = {},
): ApplicationSummary[] {
  const conditions = ["a.user_id = ?"];
  const params: unknown[] = [userId];

  if (filter.status) {
    conditions.push("a.status = ?");
    params.push(filter.status);
  }
  if (filter.company) {
    conditions.push("a.company LIKE ?");
    params.push(`%${filter.company}%`);
  }
  if (filter.tag) {
    conditions.push(
      "EXISTS (SELECT 1 FROM application_tags at JOIN tags t ON t.id = at.tag_id WHERE at.application_id = a.id AND t.name = ?)",
    );
    params.push(filter.tag);
  }

  const rows = db
    .prepare(
      `SELECT a.id, a.company, a.role, a.status, a.match_score, a.updated_at
       FROM applications a
       WHERE ${conditions.join(" AND ")}
       ORDER BY a.updated_at DESC`,
    )
    .all(...params) as ApplicationSummaryRow[];

  return rows.map((row) => ({
    id: row.id,
    company: row.company,
    role: row.role,
    status: row.status,
    matchScore: row.match_score,
    updatedAt: row.updated_at,
    tags: tagsForApplication(row.id),
  }));
}

export interface UpdateApplicationInput {
  jobUrl?: string;
  source?: string;
  company?: string;
  role?: string;
  jdText?: string;
  jdResponsibilities?: string[];
  jdRequirements?: string[];
  status?: PipelineStage;
  matchScore?: number | null;
  matchNotes?: string | null;
  gapAnalysis?: string | null;
  tailoredCv?: string | null;
  coverLetter?: string | null;
  interviewPrep?: string | null;
  connectStatus?: Application["connectStatus"];
  recruiterNotes?: string | null;
  interviewStage?: Application["interviewStage"] | null;
  interviewNotes?: string | null;
  rejectionReason?: string | null;
  learnings?: string | null;
  tags?: string[];
}

export function updateApplication(
  userId: number,
  applicationId: number,
  input: UpdateApplicationInput,
): Application | null {
  const existing = getApplication(userId, applicationId);
  if (!existing) {
    return null;
  }

  const fields: string[] = [];
  const params: unknown[] = [];

  const stringFields: [keyof UpdateApplicationInput, string][] = [
    ["jobUrl", "job_url"],
    ["source", "source"],
    ["company", "company"],
    ["role", "role"],
    ["jdText", "jd_text"],
    ["status", "status"],
    ["matchNotes", "match_notes"],
    ["gapAnalysis", "gap_analysis"],
    ["tailoredCv", "tailored_cv"],
    ["coverLetter", "cover_letter"],
    ["interviewPrep", "interview_prep"],
    ["connectStatus", "connect_status"],
    ["recruiterNotes", "recruiter_notes"],
    ["interviewStage", "interview_stage"],
    ["interviewNotes", "interview_notes"],
    ["rejectionReason", "rejection_reason"],
    ["learnings", "learnings"],
  ];

  for (const [key, column] of stringFields) {
    if (input[key] !== undefined) {
      fields.push(`${column} = ?`);
      params.push(input[key]);
    }
  }

  if (input.matchScore !== undefined) {
    fields.push("match_score = ?");
    params.push(input.matchScore);
  }

  if (input.jdResponsibilities !== undefined) {
    fields.push("jd_responsibilities = ?");
    params.push(JSON.stringify(input.jdResponsibilities));
  }

  if (input.jdRequirements !== undefined) {
    fields.push("jd_requirements = ?");
    params.push(JSON.stringify(input.jdRequirements));
  }

  fields.push("updated_at = ?");
  params.push(new Date().toISOString());

  params.push(applicationId, userId);

  db.prepare(
    `UPDATE applications SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`,
  ).run(...params);

  if (input.tags !== undefined) {
    setApplicationTags(userId, applicationId, input.tags);
  }

  return getApplication(userId, applicationId);
}

export function deleteApplication(
  userId: number,
  applicationId: number,
): boolean {
  const result = db
    .prepare("DELETE FROM applications WHERE id = ? AND user_id = ?")
    .run(applicationId, userId);
  return result.changes > 0;
}

export function searchApplications(
  userId: number,
  query: string,
): ApplicationSummary[] {
  const rows = db
    .prepare(
      `SELECT DISTINCT a.id, a.company, a.role, a.status, a.match_score, a.updated_at
       FROM applications a
       LEFT JOIN application_tags at ON at.application_id = a.id
       LEFT JOIN tags t ON t.id = at.tag_id
       WHERE a.user_id = ?
         AND (
           a.company LIKE ? OR a.role LIKE ? OR a.jd_text LIKE ?
           OR a.recruiter_notes LIKE ? OR a.learnings LIKE ?
           OR t.name LIKE ?
         )
       ORDER BY a.updated_at DESC`,
    )
    .all(userId, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`) as ApplicationSummaryRow[];

  return rows.map((row) => ({
    id: row.id,
    company: row.company,
    role: row.role,
    status: row.status,
    matchScore: row.match_score,
    updatedAt: row.updated_at,
    tags: tagsForApplication(row.id),
  }));
}

function setApplicationTags(
  userId: number,
  applicationId: number,
  tags: string[],
): void {
  db.prepare("DELETE FROM application_tags WHERE application_id = ?").run(
    applicationId,
  );

  const insertTag = db.prepare(
    "INSERT INTO tags (user_id, name) VALUES (?, ?) ON CONFLICT(user_id, name) DO NOTHING",
  );
  const findTag = db.prepare(
    "SELECT id FROM tags WHERE user_id = ? AND name = ?",
  );
  const insertLink = db.prepare(
    "INSERT OR IGNORE INTO application_tags (application_id, tag_id) VALUES (?, ?)",
  );

  for (const name of tags) {
    const trimmed = name.trim();
    if (!trimmed) {
      continue;
    }
    insertTag.run(userId, trimmed);
    const tag = findTag.get(userId, trimmed) as { id: number };
    insertLink.run(applicationId, tag.id);
  }
}
