import { ArrowUpRightIcon } from "./Icons.tsx";

function deeplinkTarget(): string {
  // Derive the origin at runtime so the deeplink works in any deployment
  // (local, staging, or production) without hardcoding a host.
  const origin = window.location.origin;
  return `https://chatgpt.com/codex/deeplink?url=${encodeURIComponent(`${origin}/app`)}`;
}

const FEATURES = [
  {
    title: "Track every application",
    body: "Keep roles, pipeline stages, and notes together from first save to final answer.",
  },
  {
    title: "Score the fit",
    body: "Check each job against your master CV and record your own match score and reasoning.",
  },
  {
    title: "Draft the materials",
    body: "Tailored CVs and cover letters live next to the job that needs them — editable by hand.",
  },
  {
    title: "Work with an agent",
    body: "Connect a WebMCP agent to analyze jobs and write drafts directly into the same fields you control.",
  },
];

export function LandingPage() {
  // WebMCP-capable browsers (ChatGPT desktop / built-in browser) expose
  // `document.modelContext`. In those, "Try it live" hands the app to the
  // agent via a deeplink. Everywhere else it opens the app directly.
  const inAgent = typeof document !== "undefined" && !!document.modelContext;
  const href = inAgent ? deeplinkTarget() : "/app";

  return (
    <main className="landing">
      <header className="landing-nav">
        <span className="landing-brand">
          <img src="/lazy-standout-logo.png" alt="" />
          <span>lazy-standout</span>
        </span>
        <a className="landing-signin" href="/login">Sign in</a>
      </header>

      <section className="landing-hero">
        <span className="landing-kicker">One calm workspace</span>
        <h1>Job searching is hard enough. The tracking shouldn't be.</h1>
        <p className="landing-subtitle">
          Keep roles, fit scores, notes, CV drafts, and interview prep together —
          and let a connected agent work alongside you in the same fields you control.
        </p>
        <div className="landing-cta">
          <a className="primary-button landing-cta-button" href={href}>
            Try it live
            <ArrowUpRightIcon />
          </a>
          {inAgent && (
            <span className="landing-deeplink-hint">Opens in ChatGPT for your agent</span>
          )}
        </div>
      </section>

      <section className="landing-features" aria-label="What lazy-standout does">
        {FEATURES.map((feature) => (
          <article className="landing-feature" key={feature.title}>
            <h2>{feature.title}</h2>
            <p>{feature.body}</p>
          </article>
        ))}
      </section>

      <footer className="landing-footer">
        <span>Works fully on its own — an agent is optional, never required.</span>
        <a className="landing-signin" href="/signup">Create an account</a>
      </footer>
    </main>
  );
}
