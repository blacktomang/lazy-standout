import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { api } from "../api.ts";

export function AuthForms({ mode }: { mode: "login" | "signup" }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "login") {
        await api.login(email, password);
      } else {
        await api.signup(email, password);
      }
      navigate({ to: "/app" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-intro" aria-label="Product introduction">
        <span className="auth-kicker">One calm workspace</span>
        <h1>Job searching is hard enough. The tracking shouldn't be.</h1>
        <p>Keep roles, notes, CV drafts, and AI-assisted work together from first save to final answer.</p>
        <div className="auth-preview" aria-hidden="true">
          <span>Saved</span><i /><span>Applied</span><i /><span>Interview</span>
        </div>
      </section>
      <form className="auth-card" onSubmit={submit}>
        <span className="auth-brand">
          <img src="/lazy-standout-logo.png" alt="" />
          <span>lazy-standout</span>
        </span>
        <h2>{mode === "login" ? "Welcome back" : "Start your search"}</h2>
        <p className="auth-subtitle">
          {mode === "login" ? "Sign in to open your application workspace." : "Create an account to keep every application organized."}
        </p>

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            minLength={8}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        {error && <div className="form-error" role="alert">{error}</div>}

        <button className="primary-button auth-submit" type="submit" disabled={loading}>
          {loading ? "Working…" : mode === "login" ? "Sign in" : "Sign up"}
        </button>

        <button
          type="button"
          className="link-button"
          onClick={() =>
            navigate({ to: mode === "login" ? "/signup" : "/login" })
          }
        >
          {mode === "login"
            ? "Need an account? Sign up"
            : "Already have an account? Sign in"}
        </button>
      </form>
    </main>
  );
}
