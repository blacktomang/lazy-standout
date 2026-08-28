import { useState } from "react";
import { api } from "../api.ts";
import { AgentToolsIcon } from "./Icons.tsx";

export function CvOnboarding({
  onSaved,
  onOpenTools,
}: {
  onSaved: () => void;
  onOpenTools: () => void;
}) {
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!content.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.saveCv(content);
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn't save your CV.");
      setSaving(false);
    }
  }

  return (
    <main className="onboarding-screen">
      <button
        className="webmcp-fab"
        type="button"
        onClick={onOpenTools}
        aria-label="View agent tools"
      >
        <AgentToolsIcon />
        <span>Agent tools</span>
      </button>

      <section className="onboarding-card">
        <span className="auth-kicker">Get started</span>
        <h1>Add your master CV</h1>
        <p>
          Paste your full CV below. It is the single source every tailored
          application, match score, and cover letter is derived from.
        </p>

        <label className="sr-only" htmlFor="onboarding-cv">Master CV content</label>
        <textarea
          id="onboarding-cv"
          className="cv-textarea"
          rows={18}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Paste your complete CV here…"
          autoFocus
        />

        {error && <div className="form-error" role="alert">{error}</div>}

        <div className="onboarding-actions">
          <button
            className="primary-button"
            type="button"
            onClick={save}
            disabled={saving || !content.trim()}
          >
            {saving ? "Saving…" : "Save my CV"}
          </button>
        </div>

        <p className="onboarding-hint">
          Prefer to let your AI collaborator do it? Ask ChatGPT to read your
          CV or an attached file and fill this in — it will update this page.
        </p>
      </section>
    </main>
  );
}
