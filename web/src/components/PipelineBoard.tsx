import type { ApplicationSummary, PipelineStage } from "@resumemate/shared";
import { PIPELINE_STAGES } from "@resumemate/shared";
import { ArrowUpRightIcon, PlusIcon } from "./Icons.tsx";

type StageFilter = PipelineStage | "all";

const STAGE_LABELS: Record<PipelineStage, string> = {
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

function relativeDate(value: string) {
  const date = new Date(value);
  const elapsedDays = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (Number.isNaN(elapsedDays)) return "Recently updated";
  if (elapsedDays <= 0) return "Updated today";
  if (elapsedDays === 1) return "Updated yesterday";
  if (elapsedDays < 7) return `Updated ${elapsedDays}d ago`;
  return `Updated ${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

function ApplicationCard({
  app,
  selected,
  onSelect,
}: {
  app: ApplicationSummary;
  selected: boolean;
  onSelect: (id: number) => void;
}) {
  return (
    <button
      type="button"
      className={`app-card ${selected ? "selected" : ""}`}
      onClick={() => onSelect(app.id)}
      aria-label={`Open ${app.role} at ${app.company}`}
    >
      <span className="app-card-topline">
        <span className="company-mark" aria-hidden="true">{app.company.slice(0, 1).toUpperCase()}</span>
        <span className="app-card-title">
          <strong>{app.role}</strong>
          <span>{app.company}</span>
        </span>
        <ArrowUpRightIcon className="card-arrow" />
      </span>
      <span className="app-card-meta">
        {app.matchScore !== null ? (
          <span className="score"><b>{app.matchScore}</b> match</span>
        ) : (
          <span className="awaiting-score">Not scored</span>
        )}
        <span className="updated-date">{relativeDate(app.updatedAt)}</span>
      </span>
      {app.tags.length > 0 && (
        <span className="tag-list">
          {app.tags.slice(0, 3).map((tag) => <span key={tag} className="tag">{tag}</span>)}
          {app.tags.length > 3 && <span className="tag-more">+{app.tags.length - 3}</span>}
        </span>
      )}
      <span className={`mobile-stage stage-${app.status}`}>{STAGE_LABELS[app.status]}</span>
    </button>
  );
}

export function PipelineBoard({
  applications,
  allApplications,
  selectedId,
  stageFilter,
  onStageFilter,
  onSelect,
  onAdd,
}: {
  applications: ApplicationSummary[];
  allApplications: ApplicationSummary[];
  selectedId: number | null;
  stageFilter: StageFilter;
  onStageFilter: (stage: StageFilter) => void;
  onSelect: (id: number) => void;
  onAdd: () => void;
}) {
  return (
    <>
      <div className="stage-filters" role="group" aria-label="Filter by application stage">
        <button
          type="button"
          className={stageFilter === "all" ? "active" : ""}
          onClick={() => onStageFilter("all")}
        >
          All <span>{allApplications.length}</span>
        </button>
        {PIPELINE_STAGES.map((stage) => {
          const count = allApplications.filter((app) => app.status === stage).length;
          return (
            <button
              key={stage}
              type="button"
              className={stageFilter === stage ? "active" : ""}
              onClick={() => onStageFilter(stage)}
            >
              {STAGE_LABELS[stage]} <span>{count}</span>
            </button>
          );
        })}
      </div>

      {applications.length === 0 ? (
        <section className="empty-board">
          <span className="empty-mark"><PlusIcon /></span>
          <h2>{allApplications.length === 0 ? "Save your first application" : "No roles match this view"}</h2>
          <p>
            {allApplications.length === 0
              ? "Add a company and role now. You can fill in the details as you go."
              : "Try another stage or clear your search to see more applications."}
          </p>
          {allApplications.length === 0 && <button type="button" onClick={onAdd}>Add application</button>}
        </section>
      ) : (
        <>
          <div className="mobile-application-list">
            {applications.map((app) => (
              <ApplicationCard key={app.id} app={app} selected={selectedId === app.id} onSelect={onSelect} />
            ))}
          </div>

          <div className="pipeline-board" aria-label="Application pipeline">
            {PIPELINE_STAGES.map((stage) => {
              const cards = applications.filter((app) => app.status === stage);
              return (
                <section key={stage} className={`pipeline-column pipeline-${stage}`}>
                  <header className="pipeline-header">
                    <span className="stage-name"><i aria-hidden="true" />{STAGE_LABELS[stage]}</span>
                    <span className="count">{cards.length}</span>
                  </header>
                  <div className="pipeline-cards">
                    {cards.map((app) => (
                      <ApplicationCard key={app.id} app={app} selected={selectedId === app.id} onSelect={onSelect} />
                    ))}
                    {cards.length === 0 && <div className="empty-column">No roles here</div>}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
