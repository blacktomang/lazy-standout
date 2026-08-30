# lazy-standout

A standalone job-application workspace where every feature remains usable without AI or WebMCP. A job seeker can manually enter match scores, CV gap notes, tailored CVs, cover letters, interview preparation, outcomes, and retrospectives.

WebMCP moves the workflow forward by letting a connected agent analyze the stored job description and CV, prepare drafts, and update those same user-editable fields. The human remains in control of decisions and final edits.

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

The portal is fully usable without WebMCP through manual input. When WebMCP is present (for example, in ChatGPT's built-in browser with WebMCP enabled), the tools are registered on the `/app` page and an agent can analyze, draft, and update the same live tracker.

## Scripts

- `npm run dev` — run server and web in watch mode
- `npm run seed` — seed the demo user and sample applications
- `npm run build` — typecheck and build all workspaces
- `npm start` — run the built server (serves the web build in production)
