import type { Story } from "../lib/types";

export type EditorState = "draft" | "in_review" | "approved" | "published" | "unpublished";

export interface StateInfo {
  id: EditorState;
  label: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  help: string;
}

export interface EditorMeta {
  states: StateInfo[];
  checklist: ChecklistItem[];
  textStatuses: string[];
}

export interface StoryListItem {
  id: string;
  title: string;
  author: string;
  language: string;
  collection: string;
  availability: string;
  state: EditorState;
  stateLabel: string;
  blockers: string[];
  updatedAt: string | null;
}

export interface StoryGates {
  text: boolean;
  sensitivity: boolean;
  literary: boolean;
  cultural: boolean;
  requiredSpecialists: boolean;
  editorial: boolean;
  rights: boolean;
  audio: boolean;
  illustrations: boolean;
  demo: boolean | null;
  experience: boolean | null;
  publicationReady: boolean;
}

export interface WorkflowInfo {
  state: EditorState;
  stateLabel: string;
  checklist: Record<string, boolean>;
  reviewDraft: { fields: Record<string, unknown>; note?: string } | null;
  previousAvailability: string | null;
  updatedAt: string | null;
}

export interface VersionMeta {
  n: number;
  at: string;
  kind: string;
  note: string;
}

export interface HistoryEvent {
  at: string;
  event: string;
  state?: string;
  note: string;
}

export interface StoryDetail {
  record: Story;
  displayText: string;
  workflow: WorkflowInfo;
  gates: StoryGates;
  blockers: string[];
  editorialGaps: string[];
  requirements: {
    literaryReviewRequired: boolean;
    culturalReviewRequired: boolean;
  };
  versions: VersionMeta[];
  history: HistoryEvent[];
}

export interface ReviewResult {
  state: EditorState;
  stateLabel: string;
  unchecked?: string[];
  gaps?: string[];
  demoted?: boolean;
  autoUnpublished?: boolean;
}

const TOKEN_KEY = "story-editor-token";

export class EditorAuthError extends Error {}

export class EditorRequestError extends Error {
  details?: unknown;
  status?: number;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = sessionStorage.getItem(TOKEN_KEY);
  const response = await fetch(`/api/editor${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "X-Editor-Token": token } : {}),
      ...(init?.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({} as Record<string, unknown>));
  if (response.status === 401) {
    sessionStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event("editor-logout"));
    throw new EditorAuthError((data as { error?: string }).error || "Sign in required.");
  }
  if (!response.ok) {
    const error = new EditorRequestError((data as { error?: string }).error || `Request failed (${response.status}).`);
    error.details = (data as { details?: unknown }).details;
    error.status = response.status;
    throw error;
  }
  return data as T;
}

function post<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) });
}

export const editorApi = {
  hasToken(): boolean {
    return Boolean(sessionStorage.getItem(TOKEN_KEY));
  },
  setToken(passphrase: string): void {
    sessionStorage.setItem(TOKEN_KEY, passphrase);
  },
  clearToken(): void {
    sessionStorage.removeItem(TOKEN_KEY);
  },
  login(passphrase: string): Promise<{ ok: boolean }> {
    return post("/login", { passphrase });
  },
  meta(): Promise<EditorMeta> {
    return request("/meta");
  },
  list(): Promise<{ stories: StoryListItem[] }> {
    return request("/stories");
  },
  detail(id: string): Promise<StoryDetail> {
    return request(`/stories/${id}`);
  },
  version(id: string, n: number): Promise<{ n: number; at: string; kind: string; note: string; record: Story }> {
    return request(`/stories/${id}/versions/${n}`);
  },
  saveText(id: string, approvedText: string, note = "", reviewedBy = ""): Promise<ReviewResult> {
    return post(`/stories/${id}/text`, { approvedText, note, reviewedBy });
  },
  saveSource(id: string, patch: Record<string, unknown>): Promise<ReviewResult> {
    return post(`/stories/${id}/source`, patch);
  },
  saveRights(id: string, patch: Record<string, unknown>): Promise<ReviewResult> {
    return post(`/stories/${id}/rights`, patch);
  },
  startReview(id: string): Promise<ReviewResult> {
    return post(`/stories/${id}/review-start`);
  },
  recordReview(
    id: string,
    payload: { checklist: Record<string, boolean>; fields: Record<string, unknown>; note?: string; approve?: boolean }
  ): Promise<ReviewResult> {
    return post(`/stories/${id}/review`, payload);
  },
  publish(id: string): Promise<ReviewResult> {
    return post(`/stories/${id}/publish`);
  },
  unpublish(id: string): Promise<ReviewResult> {
    return post(`/stories/${id}/unpublish`);
  },
  restore(id: string, n: number): Promise<ReviewResult> {
    return post(`/stories/${id}/restore`, { n });
  },
};

/** Human-friendly rendering of snake_case blocker tokens from the gate checks. */
export function prettyBlocker(token: string): string {
  return token
    .split("_")
    .map((word) => (word.length ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
}
