import { useEffect, useState } from "react";
import type { Cv, CvProposal } from "@resumemate/shared";
import { api } from "../api.ts";
import { DiffView } from "./DiffView.tsx";

export function CvEditor({
  cv,
  proposals,
  onChanged,
}: {
  cv: Cv | null;
  proposals: CvProposal[];
  onChanged: () => void;
}) {
  const [content, setContent] = useState(cv?.content ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setContent(cv?.content ?? "");
  }, [cv]);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api.saveCv(content);
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn't save your CV.");
    } finally {
      setSaving(false);
    }
  }

  async function resolve(proposalId: number, accept: boolean) {
    if (accept) {
      await api.acceptCvProposal(proposalId);
    } else {
      await api.rejectCvProposal(proposalId);
    }
    onChanged();
  }

  return (
    <section className="cv-editor">
      <div className="cv-editor-heading">
        <div>
          <h2>CV content</h2>
          <p>Markdown works best. Your edits create a new version.</p>
        </div>
        <span className="document-status">{content.trim() ? "Ready to tailor" : "Needs content"}</span>
      </div>
      <label className="sr-only" htmlFor="cv-content">Master CV content</label>
      <textarea id="cv-content" className="cv-textarea" value={content} onChange={(event) => setContent(event.target.value)} placeholder="Paste your complete CV here…" />
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="cv-actions">
        <span>{content.length.toLocaleString()} characters</span>
        <button className="primary-button" type="button" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>

      {proposals.length > 0 && (
        <div className="proposals">
          <div className="section-heading">
            <h3>Suggested edits</h3>
            <p>Review each change before updating your master CV.</p>
          </div>
          {proposals.map((proposal) => (
            <div key={proposal.id} className="proposal">
              <DiffView
                before={proposal.baseContent}
                after={proposal.proposedContent}
              />
              <div className="proposal-actions">
                <button className="primary-button" type="button" onClick={() => resolve(proposal.id, true)}>Accept changes</button>
                <button className="text-button" type="button" onClick={() => resolve(proposal.id, false)}>Dismiss</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
