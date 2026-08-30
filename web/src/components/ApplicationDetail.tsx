import { useEffect, useMemo, useState } from "react";
import type { Application } from "@resumemate/shared";
import { PIPELINE_STAGES } from "@resumemate/shared";
import { Link } from "@tanstack/react-router";
import { api } from "../api.ts";
import { ArrowUpRightIcon, CloseIcon } from "./Icons.tsx";

const STAGE_LABELS: Record<(typeof PIPELINE_STAGES)[number], string> = {
  saved: "Needs fit check", scored: "Fit checked", shortlisted: "Ready to apply", applied: "Applied",
  connected: "Applied · connected", interviewing: "Interview", offer: "Offer", rejected: "Closed", withdrawn: "Skipped",
};

function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function ApplicationDetail({ application, onChanged, onDeleted, onOpenTools, onClose, onDirtyChange }: {
  application: Application;
  onChanged: () => void;
  onDeleted: () => void;
  onOpenTools: () => void;
  onClose: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [draft, setDraft] = useState<Application>(application);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [editingScore, setEditingScore] = useState(false);
  const [scoreDraft, setScoreDraft] = useState<string>("");
  const [forceFitOpen, setForceFitOpen] = useState(false);

  useEffect(() => setDraft(application), [application]);

  const hasUnsavedChanges = useMemo(() => {
    const fields: Array<keyof Application> = [
      "matchScore", "gapAnalysis", "tailoredCv", "coverLetter",
      "interviewPrep", "matchNotes", "jdText", "rejectionReason", "learnings",
    ];
    return fields.some((key) => draft[key] !== application[key]);
  }, [draft, application]);

  useEffect(() => {
    onDirtyChange?.(hasUnsavedChanges);
  }, [hasUnsavedChanges, onDirtyChange]);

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

  async function remove() {
    setDeleting(true);
    setSaveError(null);
    try {
      await api.deleteApplication(draft.id);
      onDeleted();
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : "We couldn't remove this job.");
      setDeleting(false);
    }
  }

  function startScoreEdit() {
    setScoreDraft(draft.matchScore === null ? "" : String(draft.matchScore));
    setEditingScore(true);
    setForceFitOpen(true);
    requestAnimationFrame(() => jumpTo("match-score"));
  }

  async function commitScore() {
    const parsed = scoreDraft.trim() === "" ? null : Number(scoreDraft);
    const score = parsed === null
      ? null
      : Math.max(0, Math.min(100, Math.round(parsed)));
    setEditingScore(false);
    await update({
      matchScore: score,
      status: score !== null && draft.status === "saved" ? "scored" : draft.status,
    });
  }

  function cancelScoreEdit() {
    setEditingScore(false);
    setScoreDraft("");
  }

  function requestClose() {
    if (hasUnsavedChanges && !window.confirm("You have unsaved changes. Discard them and close?")) {
      return;
    }
    onClose();
  }

  function field<T>(key: keyof Application) {
    return { value: draft[key] as T, onChange: (value: T) => setDraft({ ...draft, [key]: value }) };
  }

  const isDecision = draft.matchScore !== null && ["saved", "scored", "shortlisted"].includes(draft.status);
  const isStrongFit = (draft.matchScore ?? 0) >= 70;
  const isApplied = ["applied", "connected"].includes(draft.status);
  const isInterview = draft.status === "interviewing";
  const isTerminal = ["offer", "rejected", "withdrawn"].includes(draft.status);

  return (
    <section className="detail-pane" aria-labelledby="application-title">
      <header className="detail-topbar"><span>Job workspace</span><button className="icon-button" type="button" onClick={requestClose} aria-label="Close details"><CloseIcon /></button></header>

      <div className="detail-content">
        <div className="detail-header">
          <span className="detail-company-mark" aria-hidden="true">{draft.company.slice(0, 1).toUpperCase()}</span>
          <div><p className="company">{draft.company}</p><h2 id="application-title">{draft.role}</h2>{draft.jobUrl && <a href={draft.jobUrl} target="_blank" rel="noreferrer">View job post <ArrowUpRightIcon /></a>}</div>
        </div>

        <details id="job-description-section" className="detail-section expandable-section" open>
          <summary><span><b>Job description</b><small>Original context</small></span></summary>
          <div className="field-group"><textarea id="job-description" rows={10} value={field<string>("jdText").value} onChange={(event) => field<string>("jdText").onChange(event.target.value)} required/><button type="button" disabled={!field<string>("jdText").value.trim()} onClick={() => update({ jdText: field<string>("jdText").value.trim() })}>Save job description</button></div>
        </details>

        <section className={`next-action ${isStrongFit && isDecision ? "positive" : ""}`} aria-labelledby="next-action-title">
          <span className="step-kicker">Your next step</span>
          {isTerminal ? <>
            <h3 id="next-action-title">Record the outcome</h3><p>Keep useful notes here so your next application gets sharper.</p>
          </> : isInterview ? <>
            <h3 id="next-action-title">Prepare for the interview</h3><p>Build likely questions and choose real examples from your experience while the job context is fresh.</p>
            <button className="primary-button" type="button" onClick={() => jumpTo("interview-prep-section")}>Open interview prep</button>
          </> : isApplied ? <>
            <h3 id="next-action-title">Application sent</h3><p>Keep this here while you wait. If an invitation arrives, move straight into interview prep.</p>
            <button className="primary-button" type="button" onClick={() => update({ status: "interviewing" })}>I got an interview</button>
          </> : draft.matchScore === null ? <>
            <h3 id="next-action-title">Check this job against your master CV</h3>
            <p>Enter your own score and fit notes, or ask a connected agent to analyze the job and CV for you.</p>
            <div className="decision-actions">
              <button className="primary-button" type="button" onClick={startScoreEdit}>Enter score manually</button>
              <button className="secondary-button" type="button" onClick={onOpenTools}>Use agent tools</button>
            </div>
          </> : isDecision && isStrongFit ? <>
            <div className="score-verdict"><strong>{draft.matchScore}</strong><span><b id="next-action-title">Good fit</b><small>Your master CV is strong enough to apply.</small></span></div>
            <div className="decision-actions">
              {draft.coverLetter && <button className="primary-button" type="button" onClick={() => update({ status: "applied" })}>Applied with cover letter</button>}
              <button className={draft.coverLetter ? "secondary-button" : "primary-button"} type="button" onClick={() => update({ status: "applied" })}>Applied without cover letter</button>
              {!draft.coverLetter && <button className="text-button" type="button" onClick={() => jumpTo("cover-letter-section")}>Draft a cover letter</button>}
            </div>
          </> : isDecision ? <>
            <div className="score-verdict"><strong>{draft.matchScore}</strong><span><b id="next-action-title">Review before applying</b><small>Only add missing skills when you genuinely have that experience.</small></span></div>
            <div className="decision-actions">
              <button className="primary-button" type="button" onClick={() => jumpTo("tailored-cv-section")}>Tailor a CV</button>
              <button className="secondary-button" type="button" onClick={() => update({ status: "scored" })}>Keep score only</button>
              <button className="text-button" type="button" onClick={() => update({ status: "withdrawn" })}>Skip this role</button>
            </div>
          </> : null}
        </section>

        <label className="stage-control"><span>Current step</span><select value={draft.status} onChange={(event) => update({ status: event.target.value })}>{PIPELINE_STAGES.map((stage) => <option key={stage} value={stage}>{STAGE_LABELS[stage]}</option>)}</select></label>

        <dl className="detail-meta">
          <div><dt>CV match</dt><dd>{draft.matchScore !== null ? `${draft.matchScore}/100` : "Not checked"}</dd></div>
          <div><dt>CV used</dt><dd>{draft.tailoredCv ? "Tailored" : "Master"}</dd></div>
          <div><dt>Letter</dt><dd>{draft.coverLetter ? "Ready" : "Optional"}</dd></div>
        </dl>

        {saveError && <div className="form-error" role="alert">{saveError}</div>}

        <details id="fit-notes-section" className="detail-section expandable-section" open={forceFitOpen || Boolean(draft.gapAnalysis) || draft.matchScore === null}>
          <summary><span><b>Fit notes</b><small>{draft.gapAnalysis ? "Gaps reviewed" : "No analysis yet"}</small></span></summary>
          <div className="field-group"><span className="field-label">Your match score <span className="field-help">0–100</span></span>{editingScore ? <div className="score-editor"><div className="score-input-wrap"><input id="match-score" type="number" min="0" max="100" inputMode="numeric" autoFocus value={scoreDraft} onChange={(event) => { const raw = event.target.value; if (raw === "") { setScoreDraft(""); return; } const n = Number(raw); setScoreDraft(String(Math.max(0, Math.min(100, n)))); }} /><span className="score-input-suffix">%</span></div><div className="inline-actions"><button type="button" onClick={commitScore} disabled={saving}>Save</button><button type="button" className="text-button" onClick={cancelScoreEdit}>Cancel</button></div></div> : <button type="button" className="score-display" onClick={startScoreEdit}>{draft.matchScore !== null ? `${draft.matchScore}/100` : "Not checked"}<span className="edit-hint">Edit</span></button>}<label htmlFor="gap-analysis">Fit and skill notes</label><textarea id="gap-analysis" rows={6} value={field<string | null>("gapAnalysis").value ?? ""} onChange={(event) => field<string | null>("gapAnalysis").onChange(event.target.value)} placeholder="What matches, what is missing, and which real experience could be emphasized…"/><p className="field-help">Never invent a skill for the score. If you have the experience but the master CV omits it, capture it here before tailoring.</p><button type="button" onClick={() => update({ gapAnalysis: field<string | null>("gapAnalysis").value })}>Save fit notes</button></div>
        </details>

        <details id="tailored-cv-section" className="detail-section expandable-section" open={Boolean(draft.tailoredCv) || (isDecision && !isStrongFit)}>
          <summary><span><b>CV for this job</b><small>{draft.tailoredCv ? "Tailored version ready" : "Using master CV"}</small></span></summary>
          <div className="field-group"><label className="sr-only" htmlFor="tailored-cv">CV tailored for this job</label><textarea id="tailored-cv" rows={14} value={field<string | null>("tailoredCv").value ?? ""} onChange={(event) => field<string | null>("tailoredCv").onChange(event.target.value)} placeholder="Create a focused version from your master CV without adding experience you do not have."/><button type="button" onClick={() => update({ tailoredCv: field<string | null>("tailoredCv").value })}>Save job-specific CV</button></div>
        </details>

        <details id="cover-letter-section" className="detail-section expandable-section" open={Boolean(draft.coverLetter)}>
          <summary><span><b>Cover letter</b><small>{draft.coverLetter ? "Ready to use" : "Optional"}</small></span></summary>
          <div className="field-group"><label className="sr-only" htmlFor="cover-letter">Cover letter</label><textarea id="cover-letter" rows={12} value={field<string | null>("coverLetter").value ?? ""} onChange={(event) => field<string | null>("coverLetter").onChange(event.target.value)} placeholder="Draft a focused letter only when the application benefits from one."/><button type="button" onClick={() => update({ coverLetter: field<string | null>("coverLetter").value })}>Save cover letter</button></div>
        </details>

        <details id="interview-prep-section" className="detail-section expandable-section" open={isInterview || Boolean(draft.interviewPrep)}>
          <summary><span><b>Interview prep</b><small>{draft.interviewPrep ? "Prep ready" : isInterview ? "Start here" : "Unlocks with an invitation"}</small></span></summary>
          <div className="field-group"><label className="sr-only" htmlFor="interview-prep">Interview prep</label><textarea id="interview-prep" rows={10} value={field<string | null>("interviewPrep").value ?? ""} onChange={(event) => field<string | null>("interviewPrep").onChange(event.target.value)} placeholder="Likely questions, company context, and real stories you want ready…"/><button type="button" onClick={() => update({ interviewPrep: field<string | null>("interviewPrep").value })}>Save interview prep</button></div>
          {draft.interviewPrep ? <div className="practice-cta"><p>Drill these questions as flashcards before the real conversation.</p><Link className="primary-button" to="/app/practice/$id" params={{ id: String(draft.id) }}>Practice interview</Link></div> : null}
        </details>

        <details className="detail-section expandable-section"><summary><span><b>Personal notes</b><small>Why this role & follow-ups</small></span></summary><div className="field-group"><label htmlFor="match-notes">Personal notes</label><textarea id="match-notes" rows={4} value={field<string | null>("matchNotes").value ?? ""} onChange={(event) => field<string | null>("matchNotes").onChange(event.target.value)} placeholder="Why this role, follow-ups, or useful context…"/><button type="button" onClick={() => update({ matchNotes: field<string | null>("matchNotes").value })}>Save notes</button></div></details>

        {draft.status === "rejected" && <div className="detail-section rejection-section"><div className="section-heading"><h3>Outcome & retrospective</h3><p>Record what happened and the lesson you want to carry into the next application.</p></div><div className="field-group"><label htmlFor="rejection-reason">Outcome notes</label><textarea id="rejection-reason" rows={4} value={field<string | null>("rejectionReason").value ?? ""} onChange={(event) => field<string | null>("rejectionReason").onChange(event.target.value)} placeholder="Feedback, timing, or your own read of what happened…"/><label htmlFor="application-learnings">Retrospective</label><textarea id="application-learnings" rows={4} value={field<string | null>("learnings").value ?? ""} onChange={(event) => field<string | null>("learnings").onChange(event.target.value)} placeholder="What will you repeat, change, or prepare differently next time?"/><button type="button" onClick={() => update({ rejectionReason: draft.rejectionReason, learnings: draft.learnings })}>Save outcome & retrospective</button></div></div>}

        <div className="remove-job">{confirmDelete ? <div><p>Remove this job and all of its notes?</p><button className="danger-button" type="button" disabled={deleting} onClick={remove}>{deleting ? "Removing…" : "Yes, remove job"}</button><button className="text-button" type="button" onClick={() => setConfirmDelete(false)}>Cancel</button></div> : <button className="text-button danger-text" type="button" onClick={() => setConfirmDelete(true)}>Remove this job</button>}</div>

        <footer className="detail-footer"><span>Updated {new Date(draft.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>{saving && <span className="working">Saving…</span>}</footer>
      </div>
    </section>
  );
}
