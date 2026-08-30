import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type {
  ActivityEvent,
  Application,
  ApplicationSummary,
  Cv,
  CvProposal,
  User,
} from "@resumemate/shared";
import { api } from "./api.ts";
import { connectSse, disconnectSse, onActivity, onDataChanged } from "./sse.ts";
import { registerModelContextTools } from "./modelContext.ts";
import { PipelineBoard, flowPhaseFor, type FlowFilter } from "./components/PipelineBoard.tsx";
import { ApplicationDetail } from "./components/ApplicationDetail.tsx";
import { CvEditor } from "./components/CvEditor.tsx";
import { CvOnboarding } from "./components/CvOnboarding.tsx";
import { ActivityLog } from "./components/ActivityLog.tsx";
import { WebMcpTools, type WebMcpStatus } from "./components/WebMcpTools.tsx";
import {
  ActivityIcon,
  AgentToolsIcon,
  BoardIcon,
  CloseIcon,
  DocumentIcon,
  PlusIcon,
  SearchIcon,
} from "./components/Icons.tsx";

type WorkspaceView = "pipeline" | "cv" | "activity";

const NAV_ITEMS: Array<{
  id: WorkspaceView;
  label: string;
  icon: typeof BoardIcon;
}> = [
  { id: "pipeline", label: "Applications", icon: BoardIcon },
  { id: "cv", label: "Master CV", icon: DocumentIcon },
  { id: "activity", label: "Activity", icon: ActivityIcon },
];

export function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [application, setApplication] = useState<Application | null>(null);
  const [cv, setCv] = useState<Cv | null>(null);
  const [proposals, setProposals] = useState<CvProposal[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [activeView, setActiveView] = useState<WorkspaceView>("pipeline");
  const [flowFilter, setFlowFilter] = useState<FlowFilter>("all");
  const [query, setQuery] = useState("");
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [creating, setCreating] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [jobUrl, setJobUrl] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jdText, setJdText] = useState("");
  const [showWebMcp, setShowWebMcp] = useState(false);
  const [webMcpStatus, setWebMcpStatus] = useState<WebMcpStatus>("checking");
  const [detailDirty, setDetailDirty] = useState(false);

  const loadCore = useCallback(async () => {
    try {
      const [applicationsData, cvData, proposalsData, activityData, userData] =
        await Promise.all([
          api.listApplications(),
          api.getCv(),
          api.listCvProposals(),
          api.listActivity(),
          api.me(),
        ]);
      setApplications(applicationsData);
      setCv(cvData);
      setProposals(proposalsData);
      setActivity(activityData);
      setUser(userData);
      setLoadError(null);
      setLoaded(true);
    } catch (caught) {
      setLoadError(
        caught instanceof Error ? caught.message : "We couldn't load your workspace.",
      );
      setLoaded(true);
    }
  }, []);

  const loadApplication = useCallback(async (id: number | null) => {
    setSelectedId(id);
    if (id === null) {
      setApplication(null);
      return;
    }
    setApplication(null);
    try {
      const data = await api.getApplication(id);
      setApplication(data);
    } catch (caught) {
      setSelectedId(null);
      setLoadError(
        caught instanceof Error ? caught.message : "We couldn't open that application.",
      );
    }
  }, []);

  useEffect(() => {
    registerModelContextTools()
      .then((active) => setWebMcpStatus(active ? "active" : "unsupported"))
      .catch(() => setWebMcpStatus("error"));
    loadCore();
    connectSse();
    const offActivity = onActivity((event) => {
      setActivity((current) => [event, ...current].slice(0, 200));
    });
    const offDataChanged = onDataChanged(() => {
      loadCore();
      if (selectedId !== null) loadApplication(selectedId);
    });
    return () => {
      offActivity();
      offDataChanged();
      disconnectSse();
    };
  }, [loadCore, loadApplication, selectedId]);

  const filteredApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return applications.filter((item) => {
      const matchesStage = flowFilter === "all" || flowPhaseFor(item) === flowFilter;
      const matchesQuery =
        !normalizedQuery ||
        item.company.toLowerCase().includes(normalizedQuery) ||
        item.role.toLowerCase().includes(normalizedQuery) ||
        item.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery));
      return matchesStage && matchesQuery;
    });
  }, [applications, query, flowFilter]);

  const activeCount = applications.filter(
    (item) => !["rejected", "withdrawn"].includes(item.status),
  ).length;
  const interviewCount = applications.filter(
    (item) => item.status === "interviewing",
  ).length;

  async function createApplication(event: React.FormEvent) {
    event.preventDefault();
    if (!company.trim() || !role.trim() || !jdText.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      const created = await api.createApplication({
        jobUrl: jobUrl.trim(),
        company: company.trim(),
        role: role.trim(),
        jdText: jdText.trim(),
      });
      setJobUrl("");
      setCompany("");
      setRole("");
      setJdText("");
      setShowQuickAdd(false);
      setActiveView("pipeline");
      setFlowFilter("all");
      await loadCore();
      await loadApplication(created.id);
    } catch (caught) {
      setCreateError(
        caught instanceof Error ? caught.message : "We couldn't save this application.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function logout() {
    await api.logout();
    navigate({ to: "/login" });
  }

  function changeView(view: WorkspaceView) {
    setActiveView(view);
    setSelectedId(null);
    setApplication(null);
  }

  if (!loaded) {
    return <div className="app-shell" aria-busy="true" />;
  }

  if (cv && cv.content.trim().length === 0) {
    return (
      <>
        <CvOnboarding onSaved={loadCore} onOpenTools={() => setShowWebMcp(true)} />
        {showWebMcp && (
          <div className="modal-layer webmcp-layer" role="presentation" onMouseDown={() => setShowWebMcp(false)}>
            <section
              className="webmcp-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="webmcp-title"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <WebMcpTools status={webMcpStatus} onClose={() => setShowWebMcp(false)} />
            </section>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to workspace</a>

      <header className="app-header">
        <div className="header-inner">
          <button
            className="brand"
            type="button"
            onClick={() => changeView("pipeline")}
            aria-label="Go to applications"
          >
            <span className="brand-mark">
              <img src="/lazy-standout-logo.png" alt="" />
            </span>
            <span>lazy-standout</span>
          </button>

          <nav className="desktop-nav" aria-label="Workspace navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={activeView === item.id ? "active" : ""}
                  onClick={() => changeView(item.id)}
                  aria-current={activeView === item.id ? "page" : undefined}
                >
                  <Icon />
                  {item.label}
                  {item.id === "activity" && activity.length > 0 && (
                    <span className="nav-count">{Math.min(activity.length, 99)}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            <button
              className="webmcp-trigger"
              type="button"
              onClick={() => setShowWebMcp(true)}
              aria-label="View agent tools"
              aria-haspopup="dialog"
            >
              <AgentToolsIcon />
              <span>Agent tools</span>
              <i className={`webmcp-dot dot-${webMcpStatus}`} aria-hidden="true" />
            </button>
            <button
              className="add-button"
              type="button"
              onClick={() => setShowQuickAdd(true)}
              aria-label="Check a new job"
            >
              <PlusIcon />
              <span>Check a job</span>
            </button>
            <div className="account-menu">
              <span className="avatar" aria-hidden="true">
                {user?.email?.slice(0, 1).toUpperCase() ?? "R"}
              </span>
              <span className="account-email">{user?.email}</span>
              <button type="button" className="logout-button" onClick={logout}>Log out</button>
            </div>
          </div>
        </div>
      </header>

      <main id="main-content" className="workspace">
        {loadError && (
          <div className="notice error-notice" role="alert">
            <span>{loadError}</span>
            <button type="button" onClick={loadCore}>Try again</button>
          </div>
        )}

        {activeView === "pipeline" && (
          <section className="workspace-view pipeline-view" aria-labelledby="page-title">
            <div className="workspace-heading">
              <div>
                <p className="eyebrow">Your decision flow</p>
                <h1 id="page-title">Know what to do next.</h1>
                <p className="page-description">
                  Check the fit, apply with confidence, and prepare when an interview lands.
                </p>
              </div>
              <dl className="summary-strip" aria-label="Application summary">
                <div><dt>Active</dt><dd>{activeCount}</dd></div>
                <div><dt>Interviews</dt><dd>{interviewCount}</dd></div>
                <div><dt>Total</dt><dd>{applications.length}</dd></div>
              </dl>
            </div>

            <div className="board-toolbar">
              <label className="search-field">
                <SearchIcon />
                <span className="sr-only">Search applications</span>
                <input
                  type="search"
                  placeholder="Search company, role, or tag"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query && (
                  <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                    <CloseIcon />
                  </button>
                )}
              </label>
              <span className="result-count">
                {filteredApplications.length} {filteredApplications.length === 1 ? "role" : "roles"}
              </span>
            </div>

            <PipelineBoard
              applications={filteredApplications}
              allApplications={applications}
              selectedId={selectedId}
              flowFilter={flowFilter}
              onFlowFilter={setFlowFilter}
              onSelect={loadApplication}
              onAdd={() => setShowQuickAdd(true)}
            />
          </section>
        )}

        {activeView === "cv" && (
          <section className="workspace-view document-view" aria-labelledby="cv-page-title">
            <div className="workspace-heading compact-heading">
              <div>
                <p className="eyebrow">Source document</p>
                <h1 id="cv-page-title">Master CV</h1>
                <p className="page-description">Keep one complete source for every tailored application.</p>
              </div>
            </div>
            <CvEditor cv={cv} proposals={proposals} onChanged={loadCore} />
          </section>
        )}

        {activeView === "activity" && (
          <section className="workspace-view activity-view" aria-labelledby="activity-page-title">
            <div className="workspace-heading compact-heading">
              <div>
                <p className="eyebrow">Shared timeline</p>
                <h1 id="activity-page-title">Activity</h1>
                <p className="page-description">A clear record of changes made by you and your AI collaborator.</p>
              </div>
            </div>
            <ActivityLog events={activity} />
          </section>
        )}
      </main>

      <nav className="mobile-nav" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={activeView === item.id ? "active" : ""}
              onClick={() => changeView(item.id)}
              aria-current={activeView === item.id ? "page" : undefined}
            >
              <Icon /><span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {showWebMcp && (
        <div className="modal-layer webmcp-layer" role="presentation" onMouseDown={() => setShowWebMcp(false)}>
          <section
            className="webmcp-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="webmcp-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <WebMcpTools status={webMcpStatus} onClose={() => setShowWebMcp(false)} />
          </section>
        </div>
      )}

      {showQuickAdd && (
        <div className="modal-layer" role="presentation" onMouseDown={() => setShowQuickAdd(false)}>
          <section
            className="quick-add-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Start with fit</p>
                <h2 id="add-title">Check a job</h2>
                <p>Paste the role once. Review it against your master CV or dedicated cv and track your own fit score and decision.</p>
              </div>
              <button className="icon-button" type="button" onClick={() => setShowQuickAdd(false)} aria-label="Close">
                <CloseIcon />
              </button>
            </div>
            <form className="quick-add" onSubmit={createApplication}>
              <label>
                <span className="field-label">Company <i aria-hidden="true">*</i></span>
                <input autoFocus placeholder="e.g. Linear" value={company} onChange={(event) => setCompany(event.target.value)} required />
              </label>
              <label>
                <span className="field-label">Role <i aria-hidden="true">*</i></span>
                <input placeholder="e.g. Product engineer" value={role} onChange={(event) => setRole(event.target.value)} required />
              </label>
              <label>
                <span className="field-label">Job link <i className="optional">Optional</i></span>
                <input type="url" inputMode="url" placeholder="https://…" value={jobUrl} onChange={(event) => setJobUrl(event.target.value)} />
              </label>
              <label>
                <span className="field-label">Job description <i aria-hidden="true">*</i></span>
                <textarea
                  rows={7}
                  placeholder="Paste the responsibilities, requirements, and other role details…"
                  value={jdText}
                  onChange={(event) => setJdText(event.target.value)}
                  required
                />
              </label>
              {createError && <div className="form-error" role="alert">{createError}</div>}
              <div className="form-actions">
                <button className="text-button" type="button" onClick={() => setShowQuickAdd(false)}>Cancel</button>
                <button className="primary-button" type="submit" disabled={creating}>
                  {creating ? "Saving…" : "Save & check fit"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedId !== null && (
        <div className="detail-layer" role="presentation" onMouseDown={() => { if (detailDirty && !window.confirm("You have unsaved changes. Discard them and close?")) return; loadApplication(null); }}>
          <aside className="detail-drawer" onMouseDown={(event) => event.stopPropagation()}>
            {application ? (
              <ApplicationDetail
                application={application}
                onChanged={() => { loadCore(); loadApplication(application.id); }}
                onDeleted={() => { loadApplication(null); loadCore(); }}
                onOpenTools={() => setShowWebMcp(true)}
                onClose={() => loadApplication(null)}
                onDirtyChange={setDetailDirty}
              />
            ) : (
              <div className="detail-skeleton" aria-label="Loading application">
                <div className="skeleton skeleton-short" />
                <div className="skeleton skeleton-title" />
                <div className="skeleton skeleton-line" />
                <div className="skeleton skeleton-block" />
                <div className="skeleton skeleton-block" />
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
