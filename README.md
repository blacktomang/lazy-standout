# lazy-standout

A standalone WebMCP application where a job seeker and an AI agent work together on the same live job-application tracker.

The agent handles judgment work — match scoring, CV gap analysis, cover-letter drafting, interview preparation, and rejection retrospectives. The human handles decisions, edits, and tracking.

## Stack

- Frontend: React + TypeScript + TanStack Router + Vite
- Backend: Node.js + TypeScript + Express
- Database: SQLite via `better-sqlite3`
- Auth: cookie-based sessions
- Styling: plain CSS

## Getting started

```bash
npm install
npm run seed
npm run dev
```

Open `http://localhost:5173` and sign in with the seeded demo account:

- Email: `demo@resumemate.dev`
- Password: `resumemate-demo`

The portal is fully usable without WebMCP. When WebMCP is present (for example, in ChatGPT's built-in browser with WebMCP enabled), the tools are registered on the `/app` page and the agent collaborates on the same live tracker.

## Scripts

- `npm run dev` — run server and web in watch mode
- `npm run seed` — seed the demo user and sample applications
- `npm run build` — typecheck and build all workspaces
- `npm start` — run the built server (serves the web build in production)
