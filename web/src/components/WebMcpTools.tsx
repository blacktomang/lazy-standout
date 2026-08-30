import { useState } from "react";
import type { ToolName } from "@resumemate/shared";
import { WEBMCP_TOOLS } from "../modelContext.ts";
import { AgentToolsIcon, ChevronIcon, CloseIcon } from "./Icons.tsx";

export type WebMcpStatus = "checking" | "active" | "unsupported" | "error";

const TOOL_GROUPS: Array<{ title: string; description: string; tools: ToolName[] }> = [
  {
    title: "Application data",
    description: "Save, find, read, and update roles in your pipeline.",
    tools: ["save_application", "get_application", "list_applications", "search_applications", "update_application"],
  },
  {
    title: "Application support",
    description: "Use the stored job description and CV to prepare stronger applications.",
    tools: ["score_match", "analyze_cv_gaps", "generate_cover_letter", "tailor_cv", "prepare_interview", "retrospective"],
  },
  {
    title: "CV workspace",
    description: "Read source documents and keep CV changes under your control.",
    tools: ["get_cv", "get_cv_attachment", "save_cv", "propose_cv_edit"],
  },
];

const STATUS_COPY: Record<WebMcpStatus, { title: string; body: string }> = {
  checking: {
    title: "Checking browser support",
    body: "The app is looking for the browser interface used to connect these tools.",
  },
  active: {
    title: "WebMCP is active",
    body: "Your agent can use these tools in this signed-in workspace.",
  },
  unsupported: {
    title: "WebMCP-ready",
    body: "You can fill every workspace field manually. Open this app in a WebMCP-compatible agent browser when you want an agent to analyze and draft for you.",
  },
  error: {
    title: "Tool registration failed",
    body: "The browser exposed WebMCP, but the tools could not be registered. Refresh the page and try again.",
  },
};

function readableName(name: string) {
  return name.replaceAll("_", " ");
}

function isReadTool(name: ToolName): boolean {
  return (
    name.startsWith("get_") ||
    name.startsWith("list_") ||
    name.startsWith("search_") ||
    ["score_match", "analyze_cv_gaps", "prepare_interview", "retrospective"].includes(name)
  );
}

function ToolRow({ name }: { name: ToolName }) {
  const tool = WEBMCP_TOOLS.find((candidate) => candidate.name === name)!;
  const [expanded, setExpanded] = useState(false);
  const read = isReadTool(name);

  return (
    <article className={`tool-row ${expanded ? "expanded" : ""}`}>
      <button
        type="button"
        className="tool-row-toggle"
        onClick={() => setExpanded((current) => !current)}
        aria-expanded={expanded}
      >
        <code>{readableName(name)}</code>
        <span className={`tool-kind tool-${read ? "read" : "write"}`}>{read ? "Read" : "Write"}</span>
        <ChevronIcon className="tool-chevron" />
      </button>
      {expanded && <p className="tool-description">{tool.description}</p>}
    </article>
  );
}

export function WebMcpTools({ status, onClose }: { status: WebMcpStatus; onClose?: () => void }) {
  const statusCopy = STATUS_COPY[status];

  return (
    <div className="webmcp-directory">
      <div className="webmcp-topbar">
        <span>Agent tools</span>
        {onClose && (
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        )}
      </div>

      <section className={`webmcp-status status-${status}`} aria-live="polite">
        <span className="webmcp-status-icon"><AgentToolsIcon /></span>
        <div>
          <span className="status-label">
            <i aria-hidden="true" />
            {status === "active" ? "Connected" : "Integration status"}
          </span>
          <h2>{statusCopy.title}</h2>
          <p>{statusCopy.body}</p>
        </div>
        <strong>{WEBMCP_TOOLS.length}<small>tools</small></strong>
      </section>

      <div className="tool-groups">
        {TOOL_GROUPS.map((group) => (
          <section className="tool-group" key={group.title}>
            <header>
              <div>
                <h2>{group.title}</h2>
                <p>{group.description}</p>
              </div>
            </header>
            <div className="tool-list">
              {group.tools.map((name) => (
                <ToolRow key={name} name={name} />
              ))}
            </div>
          </section>
        ))}
      </div>

      <p className="webmcp-footnote">
        Tools run with your signed-in session. Changes appear in the activity timeline, and proposed CV edits still require your review.
      </p>
    </div>
  );
}
