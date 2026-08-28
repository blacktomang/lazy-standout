import type {
  ActivityEvent,
  Application,
  ApplicationSummary,
  Cv,
  CvProposal,
  ToolName,
  User,
} from "@resumemate/shared";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        message = body.error;
      }
    } catch {
      // ignore body parse failures
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  me: () => request<User>("/api/auth/me"),
  login: (email: string, password: string) =>
    request<User>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  signup: (email: string, password: string) =>
    request<User>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<void>("/api/auth/logout", { method: "POST" }),

  listApplications: () =>
    request<ApplicationSummary[]>("/api/applications"),
  getApplication: (id: number) =>
    request<Application>(`/api/applications/${id}`),
  createApplication: (body: Record<string, unknown>) =>
    request<Application>("/api/applications", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateApplication: (id: number, body: Record<string, unknown>) =>
    request<Application>(`/api/applications/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteApplication: (id: number) =>
    request<void>(`/api/applications/${id}`, { method: "DELETE" }),
  listActivity: () =>
    request<ActivityEvent[]>("/api/applications/activity/log"),

  getCv: () => request<Cv>("/api/cv"),
  saveCv: (content: string) =>
    request<Cv>("/api/cv", {
      method: "PUT",
      body: JSON.stringify({ content }),
    }),
  listCvProposals: () =>
    request<CvProposal[]>("/api/cv/proposals"),
  acceptCvProposal: (id: number) =>
    request<CvProposal>(`/api/cv/proposals/${id}/accept`, { method: "POST" }),
  rejectCvProposal: (id: number) =>
    request<CvProposal>(`/api/cv/proposals/${id}/reject`, { method: "POST" }),

  tool: (name: ToolName, input: Record<string, unknown>) =>
    request<unknown>(`/api/tools/${name}`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
