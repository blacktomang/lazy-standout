import { db } from "../db.ts";
import type {
  Cv,
  CvAttachment,
  CvProposal,
  CvVersion,
} from "@resumemate/shared";

interface CvRow {
  id: number;
  user_id: number;
  content: string;
  created_at: string;
  updated_at: string;
}

function mapCv(row: CvRow): Cv {
  return {
    id: row.id,
    userId: row.user_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getCv(userId: number): Cv | null {
  const row = db
    .prepare("SELECT * FROM cv WHERE user_id = ?")
    .get(userId) as CvRow | undefined;
  return row ? mapCv(row) : null;
}

export function ensureCv(userId: number): Cv {
  const existing = getCv(userId);
  if (existing) {
    return existing;
  }
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO cv (user_id, content, created_at, updated_at) VALUES (?, '', ?, ?)",
  ).run(userId, now, now);
  return getCv(userId)!;
}

export function saveCv(userId: number, content: string): Cv {
  const cv = ensureCv(userId);
  const now = new Date().toISOString();
  db.prepare("UPDATE cv SET content = ?, updated_at = ? WHERE id = ?").run(
    content,
    now,
    cv.id,
  );
  db.prepare(
    "INSERT INTO cv_versions (cv_id, content, created_at) VALUES (?, ?, ?)",
  ).run(cv.id, content, now);
  return getCv(userId)!;
}

export function listCvVersions(userId: number): CvVersion[] {
  const cv = ensureCv(userId);
  const rows = db
    .prepare(
      "SELECT id, cv_id, content, created_at FROM cv_versions WHERE cv_id = ? ORDER BY id DESC",
    )
    .all(cv.id) as {
    id: number;
    cv_id: number;
    content: string;
    created_at: string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    cvId: row.cv_id,
    content: row.content,
    createdAt: row.created_at,
  }));
}

export function proposeCvEdit(
  userId: number,
  proposedContent: string,
): CvProposal {
  const cv = ensureCv(userId);
  const result = db
    .prepare(
      `INSERT INTO cv_proposals (cv_id, user_id, base_content, proposed_content, status)
       VALUES (?, ?, ?, ?, 'pending')`,
    )
    .run(cv.id, userId, cv.content, proposedContent);
  return getCvProposal(userId, Number(result.lastInsertRowid))!;
}

export function getCvProposal(
  userId: number,
  proposalId: number,
): CvProposal | null {
  const row = db
    .prepare("SELECT * FROM cv_proposals WHERE id = ? AND user_id = ?")
    .get(proposalId, userId) as
    | {
        id: number;
        cv_id: number;
        user_id: number;
        base_content: string;
        proposed_content: string;
        status: CvProposal["status"];
        created_at: string;
        resolved_at: string | null;
      }
    | undefined;

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    cvId: row.cv_id,
    userId: row.user_id,
    baseContent: row.base_content,
    proposedContent: row.proposed_content,
    status: row.status,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
  };
}

export function listPendingCvProposals(userId: number): CvProposal[] {
  const rows = db
    .prepare(
      "SELECT * FROM cv_proposals WHERE user_id = ? AND status = 'pending' ORDER BY id DESC",
    )
    .all(userId) as {
    id: number;
    cv_id: number;
    user_id: number;
    base_content: string;
    proposed_content: string;
    status: CvProposal["status"];
    created_at: string;
    resolved_at: string | null;
  }[];

  return rows.map((row) => ({
    id: row.id,
    cvId: row.cv_id,
    userId: row.user_id,
    baseContent: row.base_content,
    proposedContent: row.proposed_content,
    status: row.status,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
  }));
}

export function resolveCvProposal(
  userId: number,
  proposalId: number,
  accept: boolean,
): CvProposal | null {
  const proposal = getCvProposal(userId, proposalId);
  if (!proposal || proposal.status !== "pending") {
    return null;
  }

  const now = new Date().toISOString();
  db.prepare(
    "UPDATE cv_proposals SET status = ?, resolved_at = ? WHERE id = ?",
  ).run(accept ? "accepted" : "rejected", now, proposalId);

  if (accept) {
    const cv = ensureCv(userId);
    db.prepare("UPDATE cv SET content = ?, updated_at = ? WHERE id = ?").run(
      proposal.proposedContent,
      now,
      cv.id,
    );
    db.prepare(
      "INSERT INTO cv_versions (cv_id, content, created_at) VALUES (?, ?, ?)",
    ).run(cv.id, proposal.proposedContent, now);
  }

  return getCvProposal(userId, proposalId);
}

export function addCvAttachment(
  userId: number,
  originalName: string,
  mimeType: string,
  storedPath: string,
  sizeBytes: number,
): CvAttachment {
  const result = db
    .prepare(
      `INSERT INTO cv_attachments (user_id, original_name, mime_type, stored_path, size_bytes)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(userId, originalName, mimeType, storedPath, sizeBytes);

  return {
    id: Number(result.lastInsertRowid),
    userId,
    originalName,
    mimeType,
    sizeBytes,
    createdAt: new Date().toISOString(),
  };
}

export function getCvAttachment(
  userId: number,
  attachmentId: number,
): (CvAttachment & { storedPath: string }) | null {
  const row = db
    .prepare("SELECT * FROM cv_attachments WHERE id = ? AND user_id = ?")
    .get(attachmentId, userId) as
    | {
        id: number;
        user_id: number;
        original_name: string;
        mime_type: string;
        stored_path: string;
        size_bytes: number;
        created_at: string;
      }
    | undefined;

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    userId: row.user_id,
    originalName: row.original_name,
    mimeType: row.mime_type,
    storedPath: row.stored_path,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  };
}

export function listCvAttachments(userId: number): CvAttachment[] {
  const rows = db
    .prepare(
      "SELECT * FROM cv_attachments WHERE user_id = ? ORDER BY id DESC",
    )
    .all(userId) as {
    id: number;
    user_id: number;
    original_name: string;
    mime_type: string;
    size_bytes: number;
    created_at: string;
  }[];

  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    originalName: row.original_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  }));
}
