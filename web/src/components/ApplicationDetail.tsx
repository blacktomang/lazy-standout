import { useEffect, useState } from "react";
import type { Application } from "@resumemate/shared";
import { PIPELINE_STAGES } from "@resumemate/shared";
import { api } from "../api.ts";
import { ArrowUpRightIcon, CloseIcon } from "./Icons.tsx";

const STAGE_LABELS: Record<(typeof PIPELINE_STAGES)[number], string> = {
  saved: "Saved",
  scored: "Scored",
  shortlisted: "Shortlist",
  applied: "Applied",
  connected: "Connected",
  interviewing: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export function ApplicationDetail({
  application,
  onChanged,
  onClose,
}: {
  application: Application;
  onChanged: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Application>(application);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => setDraft(application), [application]);

  async function update(patch: Record<string, unknown>) {
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await api.updateApplication(draft.id, patch);
      setDraft(updated);
      onChanged();
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : "We couldn't save your changes.");
    } finally {
      setSaving(false);
    }
  }

  function field<T>(key: keyof Application) {
    return {
      value: draft[key] as T,
      onChange: (value: T) => setDraft({ ...draft, [key]: value }),
    };
  }

  return (
    <section className="detail-pane" aria-labelledby="application-title">
      <header className="detail-topbar">
        <span>Application details</span>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Close details">
          <CloseIcon />
        </button>
      </header>

      <div className="detail-content">
        <div className="detail-header">
          <span className="detail-company-mark" aria-hidden="true">
            {draft.company.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p className="company">{draft.company}</p>
            <h2 id="application-title">{draft.role}</h2>
            {draft.jobUrl && (
              <a href={draft.jobUrl} target="_blank" rel="noreferrer">
                View job post <ArrowUpRightIcon />
              </a>
            )}
          </div>
        </div>

        <label className="stage-control">
          <span>Pipeline stage</span>
          <select value={draft.status} onChange={(event) => update({ status: event.target.value })}>
            {PIPELINE_STAGES.map((stage) => (
              <option key={stage} value={stage}>{STAGE_LABELS[stage]}</option>
            ))}
          </select>
        </label>

        <dl className="detail-meta">
          <div>
            <dt>Match</dt>
            <dd>{draft.matchScore !== null ? `${draft.matchScore}/100` : "Not scored"}</dd>
          </div>
          <div>
            <dt>Connection</dt>
            <dd>{draft.connectStatus === "none" ? "Not started" : draft.connectStatus}</dd>
          </div>
          <div>
            <dt>Interview</dt>
            <dd>{draft.interviewStage ?? "Not started"}</dd>
          </div>
        </dl>

        {saveError && <div className="form-error" role="alert">{saveError}</div>}

        <div className="detail-section">
          <div className="section-heading">
            <h3>Basics</h3>
            <p>The source and notes you want close at hand.</p>
          </div>
          <div className="field-group">
            <label htmlFor="job-url">Job link</label>
            <input
              id="job-url"
              type="url"
              value={field<string>("jobUrl").value}
              onChange={(event) => field<string>("jobUrl").onChange(event.target.value)}
              placeholder="https://…"
            />
            <button type="button" onClick={() => update({ jobUrl: field<string>("jobUrl").value })}>Save link</button>
          </div>

          <div className="field-group">
            <label htmlFor="match-notes">Notes</label>
            <textarea
              id="match-notes"
              rows={4}
              value={field<string | null>("matchNotes").value ?? ""}
              onChange={(event) => field<string | null>("matchNotes").onChange(event.target.value)}
              placeholder="Why this role, next steps, or useful context…"
            />
            <button type="button" onClick={() => update({ matchNotes: field<string | null>("matchNotes").value })}>Save notes</button>
          </div>
        </div>

        <details className="detail-section expandable-section" open>
          <summary>
            <span><b>Job description</b><small>{draft.jdText ? "Saved with application" : "Missing description"}</small></span>
          </summary>
          <div className="field-group">
            <label className="sr-only" htmlFor="job-description">Job description</label>
            <textarea
              id="job-description"
              rows={10}
              value={field<string>("jdText").value}
              onChange={(event) => field<string>("jdText").onChange(event.target.value)}
              placeholder="Responsibilities, requirements, and other role details…"
              required
            />
            <button
              type="button"
              disabled={!field<string>("jdText").value.trim()}
              onClick={() => update({ jdText: field<string>("jdText").value.trim() })}
            >
              Save job description
            </button>
          </div>
        </details>

        <details className="detail-section expandable-section" open={Boolean(draft.coverLetter)}>
          <summary>
            <span><b>Cover letter</b><small>{draft.coverLetter ? "Draft ready" : "No draft yet"}</small></span>
          </summary>
          <div className="field-group">
            <label className="sr-only" htmlFor="cover-letter">Cover letter</label>
            <textarea
              id="cover-letter"
              rows={12}
              value={field<string | null>("coverLetter").value ?? ""}
              onChange={(event) => field<string | null>("coverLetter").onChange(event.target.value)}
              placeholder="Add or ask your AI collaborator to draft a tailored letter."
            />
            <button type="button" onClick={() => update({ coverLetter: field<string | null>("coverLetter").value })}>Save cover letter</button>
          </div>
        </details>

        <details className="detail-section expandable-section" open={Boolean(draft.gapAnalysis)}>
          <summary>
            <span><b>CV gap analysis</b><small>{draft.gapAnalysis ? "Analysis ready" : "Not analyzed"}</small></span>
          </summary>
          <div className="field-group">
            <label className="sr-only" htmlFor="gap-analysis">CV gap analysis</label>
            <textarea
              id="gap-analysis"
              rows={5}
              value={field<string | null>("gapAnalysis").value ?? ""}
              onChange={(event) => field<string | null>("gapAnalysis").onChange(event.target.value)}
              placeholder="Skills and experience to emphasize…"
            />
            <button type="button" onClick={() => update({ gapAnalysis: field<string | null>("gapAnalysis").value })}>Save analysis</button>
          </div>
        </details>

        <details className="detail-section expandable-section" open={draft.status === "interviewing"}>
          <summary>
            <span><b>Interview prep</b><small>{draft.interviewPrep ? "Prep ready" : "No notes yet"}</small></span>
          </summary>
          <div className="field-group">
            <label className="sr-only" htmlFor="interview-prep">Interview prep</label>
            <textarea
              id="interview-prep"
              rows={9}
              value={field<string | null>("interviewPrep").value ?? ""}
              onChange={(event) => field<string | null>("interviewPrep").onChange(event.target.value)}
              placeholder="Questions, stories, and company context…"
            />
            <button type="button" onClick={() => update({ interviewPrep: field<string | null>("interviewPrep").value })}>Save interview prep</button>
          </div>
        </details>

        {draft.status === "rejected" && (
          <div className="detail-section rejection-section">
            <div className="section-heading">
              <h3>Rejection notes</h3>
              <p>Capture what happened so patterns are easier to spot.</p>
            </div>
            <div className="field-group">
              <label className="sr-only" htmlFor="rejection-reason">Rejection reason</label>
              <textarea
                id="rejection-reason"
                rows={4}
                value={field<string | null>("rejectionReason").value ?? ""}
                onChange={(event) => field<string | null>("rejectionReason").onChange(event.target.value)}
                placeholder="Feedback, timing, or your own read…"
              />
              <button type="button" onClick={() => update({ rejectionReason: field<string | null>("rejectionReason").value })}>Save notes</button>
            </div>
          </div>
        )}

        <footer className="detail-footer">
          <span>Updated {new Date(draft.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
          {saving && <span className="working">Saving…</span>}
        </footer>
      </div>
    </section>
  );
}
