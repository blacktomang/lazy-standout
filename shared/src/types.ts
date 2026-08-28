export const PIPELINE_STAGES = [
  "saved",
  "scored",
  "shortlisted",
  "applied",
  "connected",
  "interviewing",
  "offer",
  "rejected",
  "withdrawn",
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const CONNECT_STATUSES = ["none", "sent", "accepted", "messaged"] as const;
export type ConnectStatus = (typeof CONNECT_STATUSES)[number];

export const INTERVIEW_STAGES = ["hr", "technical", "final"] as const;
export type InterviewStage = (typeof INTERVIEW_STAGES)[number];

export const CV_PROPOSAL_STATUSES = ["pending", "accepted", "rejected"] as const;
export type CvProposalStatus = (typeof CV_PROPOSAL_STATUSES)[number];

export interface User {
  id: number;
  email: string;
  createdAt: string;
}

export interface Cv {
  id: number;
  userId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CvVersion {
  id: number;
  cvId: number;
  content: string;
  createdAt: string;
}

export interface CvProposal {
  id: number;
  cvId: number;
  userId: number;
  baseContent: string;
  proposedContent: string;
  status: CvProposalStatus;
  createdAt: string;
  resolvedAt: string | null;
}

export interface CvAttachment {
  id: number;
  userId: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface Application {
  id: number;
  userId: number;
  jobUrl: string;
  source: string;
  company: string;
  role: string;
  jdText: string;
  jdResponsibilities: string[];
  jdRequirements: string[];
  status: PipelineStage;
  matchScore: number | null;
  matchNotes: string | null;
  gapAnalysis: string | null;
  tailoredCv: string | null;
  coverLetter: string | null;
  interviewPrep: string | null;
  connectStatus: ConnectStatus;
  recruiterNotes: string | null;
  interviewStage: InterviewStage | null;
  interviewNotes: string | null;
  rejectionReason: string | null;
  learnings: string | null;
  createdAt: string;
  updatedAt: string;
  tags: string[];
}

export interface ApplicationSummary {
  id: number;
  company: string;
  role: string;
  status: PipelineStage;
  matchScore: number | null;
  updatedAt: string;
  tags: string[];
}

export interface ActivityEvent {
  id: number;
  userId: number;
  actor: "human" | "agent";
  toolName: string;
  summary: string;
  createdAt: string;
}

export interface CvAttachmentPayload {
  id: number;
  name: string;
  mimeType: string;
  dataUrl: string;
}

export type ToolName =
  | "save_application"
  | "get_application"
  | "list_applications"
  | "update_application"
  | "score_match"
  | "analyze_cv_gaps"
  | "generate_cover_letter"
  | "tailor_cv"
  | "prepare_interview"
  | "retrospective"
  | "propose_cv_edit"
  | "save_cv"
  | "get_cv"
  | "search_applications"
  | "get_cv_attachment";
