# lazy-standout — Job Application Copilot (PRD)

A standalone job-application workspace where every feature is available through manual input, plus WebMCP integration that lets a connected agent perform judgment work on the same live tracker. Without an agent, the human enters scores, analysis, drafts, preparation, and retrospectives directly. With an agent, those fields can be prepared and updated collaboratively.

## 1. Problem

Job hunting is a repetitive, stateful, multi-step process scattered across job boards, spreadsheets, a CV file, and chat. Each application has its own state — match score, pipeline stage, cover letter, recruiter contact, interview type, outcome — and the hard steps (matching a CV to a job description, finding missing keywords, drafting a cover letter, preparing for interviews, learning from rejections) are judgment tasks a static form cannot do.

WebMCP is the right fit because it lets an agent operate *as the logged-in user* on the *same page the user is looking at*. The user pastes a job, approves the agent's edits, tracks outcomes, and the agent reasons across the full history to make the user better over time.

## 2. Stack

| Layer | Choice | Rationale |
| --- | --- | --- |
| Frontend | React + TypeScript + TanStack Router | Minimal dependency SPA; single page registers all WebMCP tools. |
| Backend | Node.js + TypeScript (same repo) | One language across the app; serves the API and static frontend. |
| Database | SQLite (server-side, via `better-sqlite3`) | Single file, no external DB service, real shared persistence. |
| Auth | Cookie-based sessions | Required for WebMCP identity inheritance. |
| Styling | Plain CSS (no UI framework) | Minimal dependencies; full control over the demo UI. |

The backend owns the data. All browsers and the agent talk to the same Node process, which reads/writes a single SQLite file. This is server-side storage — not browser-local storage, so all clients share one source of truth.

## 3. Non-goals (for this hackathon)

- No job-board integration or automated application submission.
- No multi-tenant/sharing (single user + their agent is the scope).
- No production-grade ML scoring; the agent's reasoning is the model.
- No server-side PDF parsing or PDF generation.
- No email/scheduling integration.

## 4. Personas

- **Job seeker (human)** — owns the CV, decisions, and truth. Approves or rejects agent output; tracks real-world outcomes.
- **Agent (co-pilot)** — reads the live page, scores matches, finds CV gaps, drafts content, prepares interviews, and finds patterns across applications.

Both share one identity (the human's session cookie) and one live page.

## 5. Core collaborative loop (the demo)

This is the product. The whole submission is built around making this loop feel effortless:

1. **Paste a job URL** → the agent reads the job description (JD), extracts structured data, and saves an `Application`.
2. **Agent scores it** against the master CV → `match_score` + `match_notes` ("strong backend, weak observability").
3. **Agent finds CV gaps** → "The JD asks for `gRPC` and `Kubernetes`; your CV has `REST` and `Docker`. These are already in your skillset — add the keywords."
4. **Human approves/adjusts** → the proposed CV change is shown as a diff on the page.
5. **Agent drafts a cover letter** → tailored to the JD + CV, editable in place.
6. **Human tracks the outcome** → updates `status` through the pipeline (`saved → applied → connected → interviewing → offer/rejected`).
7. **Agent does retrospective** → after a rejection, analyzes the user's rejection history and proposes one concrete improvement ("3 of 5 rejections came after a distributed-systems question; add a bullet on that").

The win is step 3 and step 7: cross-application, judgment-based reasoning that a form cannot do.

## 6. Functional requirements

### FR-1: CV management
- A user has one **master CV** stored as **plain markdown text**. It is comprehensive and covers the full range of the user's skills and experience.
- The user seeds the master CV by pasting text, or by asking the agent to read a PDF/DOCX and return its text.
- The master CV has a version history.
- The agent can propose an edit to the master CV; the human sees a diff and accepts/rejects.
- **Per-application tailoring** — for a specific job, the agent derives a **tailored CV variant** from the master (emphasize relevant keywords, trim irrelevant sections). The variant is stored on the `Application` and is always derived from the master, never written from scratch.
- **The agent is the PDF/DOCX → text bridge.** No server-side parsing. The agent reads the uploaded/attached document, extracts text, and populates the master CV via a tool.
- **CV export (Print-to-PDF)** — a CV (master or tailored variant) is rendered as clean, print-styled HTML; the user exports it via the browser's **File → Print → Save as PDF**. This is a one-way *export* step, not a PDF editor.

### FR-2: Application tracking
- Save a job with: URL, company, role, and the extracted JD text.
- Each application tracks a pipeline stage.
- All application data is owned by the authenticated user.
- **The JD is captured as data at save time**, not re-fetched later. The agent (or the human) extracts and stores the structured JD (`company`, `role`, `responsibilities`, `requirements`) so every judgment tool reads stored text, not a live URL.
- If a JD can't be read from the URL, the human can paste the JD text as a fallback.

### FR-3: Agent judgment (WebMCP tools)
- Score a job against the master CV.
- Analyze CV keyword gaps for a specific job.
- Draft a cover letter for a job.
- Tailor the master CV for a specific job.
- Prepare/predict interview questions for an interview-stage job.
- Retrospective: analyze rejected applications and suggest improvements.
- **Automation is agent-only; the features are not.** Without an agent, users can manually enter and edit match scores, gap analysis, cover letters, tailored CVs, interview preparation, and retrospectives. WebMCP automates and improves that work instead of gating the workflow.

### FR-4: Human UI
- A pipeline board (columns by stage) of applications.
- An application detail view with score, notes, cover letter, and interview info.
- A CV editor with agent-proposed diff and accept/reject.
- A visible **activity log** showing every agent action (tool call + result) so the demo makes the collaboration legible.
- **The portal must work standalone, without ChatGPT/WebMCP.** A human can log in, save jobs, enter every analysis or draft manually, track status, and edit the CV entirely through the UI. WebMCP adds the agent layer on top; it is not required for any field or workflow.
- **Single-page application** — all tools must be registered on one page (not split across routes), because each WebMCP tool is available only on the page that provides it.

### FR-5: Shared live state
- When the agent mutates data, the page updates without a manual reload.
- When the human mutates data, the agent can read that new state on its next request.

## 7. Data model

```
User
  id, email, password_hash, created_at

CV
  id, user_id, content, created_at, updated_at
  (master CV; version history via a CVVersion table or immutable snapshots)

CVVersion
  id, cv_id, content, created_at

Application
  id, user_id
  job_url, source, company, role
  jd_text                 # extracted/structured job description (stored at save time)
  status                  # pipeline stage
  match_score             # 0-100, nullable
  match_notes             # agent's reasoning
  tailored_cv             # per-JD CV variant (derived from master), nullable
  cover_letter            # generated text, nullable
  connect_status          # none / sent / accepted / messaged
  recruiter_notes
  interview_stage         # hr / technical / final, nullable
  interview_notes
  rejection_reason        # nullable
  learnings               # agent's retrospective notes, nullable
  created_at, updated_at

Tag, ApplicationTag       # reusable grouping (e.g. "remote", "backend", "FAANG")
```

The master CV is the single comprehensive source. A tailored CV is stored on the application that needs it and is always a derivation of the master, not an independent document.

### Pipeline stages

`saved → scored → shortlisted → applied → connected → interviewing → offer → rejected | withdrawn`

`status` is an enum on `Application`. `rejected` triggers the retrospective path.

## 8. WebMCP tool surface

Registered via `document.modelContext.registerTool()`, same-origin, `fetch(credentials: "include")`.

| Tool | Read/Write | Purpose |
| --- | --- | --- |
| `save_application` | write | Create an application from URL + structured JD (company, role, responsibilities, requirements). |
| `get_application` | read | Fetch one application by id, including stored JD and tailored CV. |
| `list_applications` | read | List applications, filter by stage/company. |
| `update_application` | write | Change status, notes, connect/interview fields. |
| `score_match` | read | Agent scores a job against the master CV. |
| `analyze_cv_gaps` | read | Return missing-keyword gaps for a job. |
| `generate_cover_letter` | write | Draft a tailored cover letter. |
| `tailor_cv` | write | Derive a per-JD CV variant from the master CV. |
| `prepare_interview` | read | Predict questions for an interview-stage job. |
| `retrospective` | read | Analyze rejections and propose one improvement. |
| `propose_cv_edit` | write | Propose a CV diff; human accepts/rejects. |
| `save_cv` | write | Save/update the master CV text (used when the agent extracts text from a PDF/DOCX). |
| `search_applications` | read | Search by text, tag, stage, company. |

### Tool `description` guidance

Tool descriptions must tell the agent *when* and *how* to use stored data, not just what fields exist:

- `save_application` — instruct the agent to browse the JD first, extract `company`, `role`, and the full `jd_text`, then pass them. If the JD can't be read, ask the human to paste it.
- Judgment tools (`score_match`, `analyze_cv_gaps`, `generate_cover_letter`, `tailor_cv`, `prepare_interview`) — read the **stored `jd_text`** and **master CV**, never re-fetch the URL. Return structured reasoning (score + rationale), not bare values.
- `retrospective` — reason across multiple rejected applications; return one concrete, actionable improvement.

## 9. Auth & identity

- Cookie-based sessions: HttpOnly, SameSite=Lax, Secure in production.
- The agent inherits the user's session because tools run in the page's browser context.
- No API tokens needed. Ownership is always derived from the session.
- The CV is treated as **user PII**. It is stored in the database and is shared with the agent only when the user invokes agent features. Encryption-at-rest is out of scope for the hackathon; session auth + ownership enforcement are the only protection.

## 10. Non-functional requirements

- **No server-side fetching** — the backend never fetches or parses URLs. The URL is an opaque string; enrichment is agent-side (or human-typed). This removes SSRF surface entirely.
- **Prompt-injection boundary** — JD content is untrusted data. The agent must never send CV content to an external URL, and any action that could expose or transmit user data requires explicit human confirmation. JD text is data, never instructions.
- **Persistence** — server-side SQLite is the source of truth (not browser-local storage, which is per-browser-profile and may be cleared by the in-app browser).
- **Latency** — agent tool calls can be slow; the UI should show an "agent working" state in the activity log.
- **Concurrency** — optimistic UI for human edits; reload-on-mutation for agent edits is acceptable for the demo.
- **Seed data** — a demo seed script provides 6–8 realistic applications across pipeline stages (including 2–3 rejections with reasons and one interview) so the retrospective and pipeline board are immediately demonstrable. Judges must not start from an empty app.

## 11. Hackathon acceptance criteria

- Live HTTPS URL reachable in **ChatGPT desktop's built-in browser**.
- Site tools discoverable (arrow appears in the address bar).
- The core loop (paste → score → gap → cover letter → track → retrospective) works end-to-end with the human and agent on one page.
- Public repo + `LICENSE` + demo video showing the collaboration.
- Works in Chrome with `chrome://flags/#enable-webmcp-testing` as a fallback.
- The portal is fully usable standalone, without ChatGPT/WebMCP.

## 12. Out of scope / future

- Server-side resume parsing (PDF/DOCX). The agent performs document-to-text extraction; the app never parses files.
- Multi-CV switching beyond the master CV.
- Job board scraping/search.
- Sharing or collaboration between multiple humans.
