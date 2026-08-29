import type { ToolName } from "@resumemate/shared";
import { api } from "./api.ts";

export interface ToolDescriptor {
  name: ToolName;
  description: string;
  inputSchema: Record<string, unknown>;
}

declare global {
  interface Document {
    modelContext?: {
      registerTool: (descriptor: {
        name: string;
        description: string;
        inputSchema: Record<string, unknown>;
        execute: (
          input: Record<string, unknown>,
          options?: { signal?: AbortSignal },
        ) => Promise<unknown>;
      }) => Promise<void>;
    };
  }
}

export const WEBMCP_TOOLS: ToolDescriptor[] = [
  {
    name: "save_application",
    description:
      "Create a new job application. Browse the job description (JD) URL first, extract the company, role, full jd_text, and when available the responsibilities and requirements arrays, then pass them here. If the JD cannot be read from the URL, ask the human to paste it before calling this tool.",
    inputSchema: {
      type: "object",
      properties: {
        jobUrl: { type: "string" },
        source: { type: "string" },
        company: { type: "string" },
        role: { type: "string" },
        jdText: { type: "string" },
        jdResponsibilities: { type: "array", items: { type: "string" } },
        jdRequirements: { type: "array", items: { type: "string" } },
        status: { type: "string" },
        tags: { type: "array", items: { type: "string" } },
      },
      required: ["company", "role", "jdText"],
    },
  },
  {
    name: "get_application",
    description:
      "Fetch one application by id, including its stored job description, tailored CV, score, notes, cover letter, interview prep, and tags. Read stored data; do not re-fetch the job URL.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "number" } },
      required: ["id"],
    },
  },
  {
    name: "list_applications",
    description:
      "List applications, optionally filtered by stage, company, or tag. Use this to understand the current pipeline before scoring, updating, or running a retrospective.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string" },
        company: { type: "string" },
        tag: { type: "string" },
      },
    },
  },
  {
    name: "update_application",
    description:
      "Update an existing application by id. This is the single write tool for persisting judgment results: change status, match score and notes, gap analysis, cover letter, tailored CV, interview prep, connect/interview fields, rejection reason, learnings, and tags. Only set fields you intend to change.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "number" },
        jobUrl: { type: "string" },
        source: { type: "string" },
        company: { type: "string" },
        role: { type: "string" },
        jdText: { type: "string" },
        jdResponsibilities: { type: "array", items: { type: "string" } },
        jdRequirements: { type: "array", items: { type: "string" } },
        status: { type: "string" },
        matchScore: { type: ["number", "null"] },
        matchNotes: { type: ["string", "null"] },
        gapAnalysis: { type: ["string", "null"] },
        tailoredCv: { type: ["string", "null"] },
        coverLetter: { type: ["string", "null"] },
        interviewPrep: { type: ["string", "null"] },
        connectStatus: { type: "string" },
        recruiterNotes: { type: ["string", "null"] },
        interviewStage: { type: ["string", "null"] },
        interviewNotes: { type: ["string", "null"] },
        rejectionReason: { type: ["string", "null"] },
        learnings: { type: ["string", "null"] },
        tags: { type: "array", items: { type: "string" } },
      },
      required: ["id"],
    },
  },
  {
    name: "score_match",
    description:
      "Score a job against the master CV. Read the stored jd_text for the application and the master CV, never re-fetch the URL. Return a score from 0 to 100 with a short match_notes rationale that names strengths and weaknesses. Then persist the result by calling update_application with matchScore and matchNotes.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "number" } },
      required: ["id"],
    },
  },
  {
    name: "analyze_cv_gaps",
    description:
      "Find missing-keyword gaps between the master CV and a stored job description. Read the stored jd_text and master CV, and return concrete gaps such as 'JD asks for gRPC and Kubernetes; CV has REST and Docker.' Then persist the result by calling update_application with gapAnalysis.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "number" } },
      required: ["id"],
    },
  },
  {
    name: "generate_cover_letter",
    description:
      "Draft a cover letter tailored to the stored job description and master CV. Read the stored jd_text and master CV. Return the full cover letter text, then persist it by calling update_application with coverLetter.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "number" } },
      required: ["id"],
    },
  },
  {
    name: "tailor_cv",
    description:
      "Derive a tailored CV variant from the master CV for a specific application. Emphasize relevant keywords and trim irrelevant sections; always derive from the master CV, never write from scratch. Read the stored jd_text and master CV, return the tailored markdown, then persist it by calling update_application with tailoredCv.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "number" } },
      required: ["id"],
    },
  },
  {
    name: "prepare_interview",
    description:
      "Predict interview questions for an interview-stage application. Read the stored jd_text, master CV, and existing interview_notes. Return a structured set of likely questions and talking points, then persist the result by calling update_application with interviewPrep.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "number" } },
      required: ["id"],
    },
  },
  {
    name: "retrospective",
    description:
      "Analyze rejected applications and propose one concrete, actionable improvement. Reason across multiple rejected applications using their rejection_reason and learnings fields, and return exactly one improvement the human can act on next.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "propose_cv_edit",
    description:
      "Propose an edit to the master CV. The proposed text is shown to the human as a diff, and they accept or reject it. This tool creates a pending proposal; it does not change the master CV directly.",
    inputSchema: {
      type: "object",
      properties: { proposedContent: { type: "string" } },
      required: ["proposedContent"],
    },
  },
  {
    name: "save_cv",
    description:
      "Save or update the master CV markdown text. Use this when the human pastes CV text or when you have extracted text from an attached PDF/DOCX via get_cv_attachment.",
    inputSchema: {
      type: "object",
      properties: { content: { type: "string" } },
      required: ["content"],
    },
  },
  {
    name: "get_cv",
    description:
      "Read the current master CV and whether it is still empty. Use this first thing when the user has not yet provided a CV: if isEmpty is true, the user has not completed onboarding, so prompt them to paste their CV or offer to extract one from an attachment before doing any scoring, tailoring, or cover-letter work.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "search_applications",
    description:
      "Search applications by text, tag, stage, or company. Use this to find relevant application history before reasoning across the pipeline.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
    },
  },
  {
    name: "get_cv_attachment",
    description:
      "Get a stored CV attachment (PDF/DOCX) as a base64 data URL so you can extract its text yourself. After extraction, persist the resulting markdown by calling save_cv.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "number" } },
      required: ["id"],
    },
  },
];

let registrationPromise: Promise<boolean> | null = null;

async function registerTools(): Promise<boolean> {
  const modelContext = document.modelContext;
  if (!modelContext) {
    return false;
  }

  for (const tool of WEBMCP_TOOLS) {
    await modelContext.registerTool({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
      execute: (input) => api.tool(tool.name, input),
    });
  }
  return true;
}

export function registerModelContextTools(): Promise<boolean> {
  registrationPromise ??= registerTools();
  return registrationPromise;
}
