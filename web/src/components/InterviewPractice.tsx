import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import type { Application } from "@resumemate/shared";
import { animate } from "animejs";
import { api } from "../api.ts";
import { CloseIcon } from "./Icons.tsx";
import { parseInterviewPrep, type PracticeCard } from "./interviewPrep.ts";

export function InterviewPractice() {
  const { id } = useParams({ strict: false });
  const appId = Number(id);

  const [application, setApplication] = useState<Application | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const animatingRef = useRef(false);

  useEffect(() => {
    let alive = true;
    api
      .getApplication(appId)
      .then((app) => alive && setApplication(app))
      .catch((caught) =>
        alive && setError(
          caught instanceof Error ? caught.message : "We couldn't open this application.",
        ),
      );
    return () => {
      alive = false;
    };
  }, [appId]);

  const cards = useMemo<PracticeCard[]>(
    () => (application ? parseInterviewPrep(application.interviewPrep ?? "") : []),
    [application],
  );

  const animateIn = useCallback((direction: 1 | -1) => {
    const el = cardRef.current;
    if (!el) return;
    animate(el, {
      translateX: [direction * 48, 0],
      opacity: [0, 1],
      rotateY: [direction * -6, 0],
      duration: 420,
      ease: "outCubic",
      onComplete: () => {
        animatingRef.current = false;
      },
    });
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (animatingRef.current) return;
      if (next < 0 || next >= cards.length) return;
      animatingRef.current = true;
      const direction = next > index ? 1 : -1;
      setFlipped(false);
      // Reset 3D transform before sliding to the next card.
      const el = cardRef.current;
      if (el) {
        el.style.transform = "rotateY(0deg)";
        el.style.transformStyle = "preserve-3d";
      }
      setIndex(next);
      animateIn(direction);
    },
    [cards.length, index, animateIn],
  );

  const flip = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    setFlipped((current) => {
      const next = !current;
      animate(el, {
        rotateY: next ? 180 : 0,
        duration: 500,
        ease: "inOutQuad",
        onUpdate: () => {
          const rot = Number(
            (el.style.transform.match(/rotateY\(([-\d.]+)deg\)/) ?? [])[1] ?? 0,
          );
          const showFront = Math.abs(rot) < 90;
          if (frontRef.current) frontRef.current.style.visibility = showFront ? "visible" : "hidden";
          if (backRef.current) backRef.current.style.visibility = showFront ? "hidden" : "visible";
        },
      });
      return next;
    });
  }, []);

  // Keyboard shortcuts.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") goTo(index + 1);
      else if (event.key === "ArrowLeft") goTo(index - 1);
      else if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        flip();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, flip, index]);

  if (error) {
    return (
      <div className="practice-shell">
        <div className="practice-error" role="alert">
          <p>{error}</p>
          <Link className="primary-button" to="/app">Back to workspace</Link>
        </div>
      </div>
    );
  }

  if (!application) {
    return <div className="practice-shell" aria-busy="true"><div className="practice-loading">Loading cards…</div></div>;
  }

  const card = cards[index] ?? null;
  const hasCards = cards.length > 0;

  return (
    <div className="practice-shell">
      <header className="practice-topbar">
        <Link className="practice-back" to="/app">
          <CloseIcon /> <span>Exit practice</span>
        </Link>
        <div className="practice-context">
          <span className="practice-company">{application.company}</span>
          <span className="practice-role">{application.role}</span>
        </div>
      </header>

      <main className="practice-stage">
        {!hasCards ? (
          <div className="practice-empty">
            <h1>Nothing to practice yet</h1>
            <p>Generate interview prep first, then come back to drill the questions.</p>
            <Link className="primary-button" to="/app">Back to workspace</Link>
          </div>
        ) : (
          <>
            <div className="practice-progress">
              <span className="practice-count">
                Card {index + 1} / {cards.length}
              </span>
              <div className="practice-track">
                <div
                  className="practice-fill"
                  style={{ width: `${((index + 1) / cards.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="practice-card-wrap">
              <div
                ref={cardRef}
                className={`practice-card ${flipped ? "is-flipped" : ""}`}
                onClick={flip}
                role="button"
                tabIndex={0}
                aria-label={flipped ? "Show question" : "Show answer"}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    flip();
                  }
                }}
              >
                <div ref={frontRef} className="practice-face practice-front">
                  <span className="practice-face-label">Question</span>
                  <p className="practice-question">{card?.question}</p>
                  <span className="practice-hint">Tap to reveal answer</span>
                </div>
                <div ref={backRef} className="practice-face practice-back">
                  <span className="practice-face-label">Answer</span>
                  <p className="practice-answer">{card?.answer}</p>
                </div>
              </div>
            </div>

            <div className="practice-controls">
              <button
                className="practice-nav"
                type="button"
                disabled={index === 0}
                onClick={() => goTo(index - 1)}
              >
                ← Previous
              </button>
              <button
                className="primary-button practice-flip"
                type="button"
                onClick={flip}
              >
                {flipped ? "Show question" : "Show answer"}
              </button>
              <button
                className="practice-nav"
                type="button"
                disabled={index === cards.length - 1}
                onClick={() => goTo(index + 1)}
              >
                Next →
              </button>
            </div>

            <p className="practice-tip">
              Space / Enter to flip · ← → to move between cards
            </p>
          </>
        )}
      </main>
    </div>
  );
}
