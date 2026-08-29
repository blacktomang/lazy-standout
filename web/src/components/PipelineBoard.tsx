import type { ApplicationSummary, PipelineStage } from "@resumemate/shared";
import { ArrowUpRightIcon, PlusIcon } from "./Icons.tsx";

export type FlowPhase = "check" | "decide" | "applied" | "interview" | "outcome";
export type FlowFilter = FlowPhase | "all";

const STAGE_LABELS: Record<PipelineStage, string> = {
  saved: "Saved", scored: "Fit checked", shortlisted: "Ready", applied: "Applied",
  connected: "Applied", interviewing: "Interview", offer: "Offer", rejected: "Closed", withdrawn: "Skipped",
};

const FLOW_PHASES: Array<{ id: FlowPhase; label: string; hint: string }> = [
  { id: "check", label: "Check fit", hint: "Compare with master CV" },
  { id: "decide", label: "Decide", hint: "Apply, tailor, or skip" },
  { id: "applied", label: "Applied", hint: "Waiting for a response" },
  { id: "interview", label: "Interview", hint: "Prepare for the conversation" },
  { id: "outcome", label: "Outcome", hint: "Offer or closed" },
];

export function flowPhaseFor(app: ApplicationSummary): FlowPhase {
  if (["offer", "rejected", "withdrawn"].includes(app.status)) return "outcome";
  if (app.status === "interviewing") return "interview";
  if (["applied", "connected"].includes(app.status)) return "applied";
  if (app.matchScore === null) return "check";
  return "decide";
}

function relativeDate(value: string) {
  const date = new Date(value);
  const elapsedDays = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (Number.isNaN(elapsedDays)) return "Recently updated";
  if (elapsedDays <= 0) return "Updated today";
  if (elapsedDays === 1) return "Updated yesterday";
  if (elapsedDays < 7) return `Updated ${elapsedDays}d ago`;
  return `Updated ${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

function scoreLabel(score: number | null) {
  if (score === null) return "Fit not checked";
  if (score >= 80) return "Strong fit";
  if (score >= 70) return "Good fit";
  return "Needs a decision";
}

function ApplicationCard({ app, selected, onSelect }: { app: ApplicationSummary; selected: boolean; onSelect: (id: number) => void }) {
  const phase = flowPhaseFor(app);
  return (
    <button type="button" className={`app-card ${selected ? "selected" : ""}`} onClick={() => onSelect(app.id)} aria-label={`Open ${app.role} at ${app.company}`}>
      <span className="app-card-topline">
        <span className="company-mark" aria-hidden="true">{app.company.slice(0, 1).toUpperCase()}</span>
        <span className="app-card-title"><strong>{app.role}</strong><span>{app.company}</span></span>
        <ArrowUpRightIcon className="card-arrow" />
      </span>
      <span className="app-card-meta">
        <span className={app.matchScore === null ? "awaiting-score" : "score"}>{app.matchScore !== null && <b>{app.matchScore}</b>} {scoreLabel(app.matchScore)}</span>
        <span className="updated-date">{relativeDate(app.updatedAt)}</span>
      </span>
      {app.tags.length > 0 && <span className="tag-list">{app.tags.slice(0, 3).map((tag) => <span key={tag} className="tag">{tag}</span>)}{app.tags.length > 3 && <span className="tag-more">+{app.tags.length - 3}</span>}</span>}
      <span className={`mobile-stage stage-${phase}`}>{STAGE_LABELS[app.status]}</span>
    </button>
  );
}

export function PipelineBoard({ applications, allApplications, selectedId, flowFilter, onFlowFilter, onSelect, onAdd }: {
  applications: ApplicationSummary[]; allApplications: ApplicationSummary[]; selectedId: number | null;
  flowFilter: FlowFilter; onFlowFilter: (phase: FlowFilter) => void; onSelect: (id: number) => void; onAdd: () => void;
}) {
  return (
    <>
      <div className="stage-filters" role="group" aria-label="Filter by next step">
        <button type="button" className={flowFilter === "all" ? "active" : ""} onClick={() => onFlowFilter("all")}>All <span>{allApplications.length}</span></button>
        {FLOW_PHASES.map((phase) => { const count = allApplications.filter((app) => flowPhaseFor(app) === phase.id).length; return <button key={phase.id} type="button" className={flowFilter === phase.id ? "active" : ""} onClick={() => onFlowFilter(phase.id)}>{phase.label} <span>{count}</span></button>; })}
      </div>

      {applications.length === 0 ? (
        <section className="empty-board">
          <span className="empty-mark"><PlusIcon /></span>
          <h2>{allApplications.length === 0 ? "Check your first job" : "Nothing needs this step"}</h2>
          <p>{allApplications.length === 0 ? "Paste a job description and start with a fit check against your master CV." : "Choose another step or clear your search."}</p>
          {allApplications.length === 0 && <button type="button" onClick={onAdd}>Check a job</button>}
        </section>
      ) : <>
        <div className="mobile-application-list">{applications.map((app) => <ApplicationCard key={app.id} app={app} selected={selectedId === app.id} onSelect={onSelect} />)}</div>
        <div className="pipeline-board" aria-label="Job decision flow">
          {FLOW_PHASES.map((phase) => {
            const cards = applications.filter((app) => flowPhaseFor(app) === phase.id);
            return <section key={phase.id} className={`pipeline-column pipeline-${phase.id}`}>
              <header className="pipeline-header"><span className="stage-name"><i aria-hidden="true" />{phase.label}</span><span className="count">{cards.length}</span><small>{phase.hint}</small></header>
              <div className="pipeline-cards">{cards.map((app) => <ApplicationCard key={app.id} app={app} selected={selectedId === app.id} onSelect={onSelect} />)}{cards.length === 0 && <div className="empty-column">Nothing here</div>}</div>
            </section>;
          })}
        </div>
      </>}
    </>
  );
}
