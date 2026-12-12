export type Role = "team" | "admin" | "demo";

export type Team = {
  id: number;
  name: string;
  score: number;
  stageScore: number;
  c1?: number;
  c2?: number;
  active: boolean;
  submitted?: boolean;
  online?: boolean;
};

export type Fact = {
  no: number;
  text: string;
};

export type Task = {
  id: string;
  person: { name: string; first: string; years: string };
  role: string;
  portrait: string;
  facts: Fact[];
  errors?: number[];
  reveal?: string;
  portraitOriginal?: string | null;
  source?: string;
  visualError?: number | null;
  visualLabel?: string | null;
};

export type Task2 = {
  id: string;
  title: string;
  card?: string;
  layout?: "pair" | "wide" | "trio" | "stack" | "hero" | "dialog";
  images: string[];
  prompt: string;
  answer?: string;
  accept?: string[];
  partial?: string[];
  rubric?: { six: string; three: string; zero: string };
  source?: string;
  note?: string;
};

export type Answer2 = {
  teamId: number;
  taskId: string;
  text: string;
  score: number;
  submittedAt: number | null;
  status: string;
};

export type Answer = {
  teamId: number;
  taskId: string;
  selections: number[];
  score: number;
  correct: number;
  wrong: number;
  submittedAt: number | null;
  status: string;
};

export type ResultRow = {
  teamId: number;
  name: string;
  place: number;
  score: number;
  total: number;
  taskId?: string | null;
  title?: string | null;
  text?: string;
  person?: string | null;
  selections?: number[];
  errors?: number[];
  submitted?: boolean;
  status?: string;
  c1?: number;
  c2?: number;
};

export type VoiceCatalog = {
  opening: string[];
  rules: string[];
  start: string[];
  timer: Record<string, string>;
  results: string[];
  transition: string[];
};

export type MusicState = {
  track: string;
  playing: boolean;
  volume: number;
  tracks: string[];
};

export type Rules = {
  facts: number;
  choose: number;
  answerSec: number;
  contestMin: number;
  imagesMin?: number;
  imagesMax?: number;
  answerMax?: number;
  maxScore?: number;
};

export type GameState = {
  phase: "waiting" | "rules" | "answering" | "paused" | "jury" | "results";
  stage: number;
  contest: 1 | 2;
  stageTitle: string;
  rules: Rules;
  timer: { running: boolean; duration: number; remaining: number };
  teams: Team[];
  myTeam?: Team | null;
  myTask?: Task | null;
  myTask2?: Task2 | null;
  myAnswer?: {
    taskId: string;
    selections: number[];
    submittedAt: number;
    score?: number;
  } | null;
  myAnswer2?: {
    taskId: string;
    text: string;
    submittedAt: number | null;
    score?: number;
  } | null;
  myDraft?: string;
  myResult?: (ResultRow & { task: Task | null }) | null;
  myResult2?: (ResultRow & { task: Task2 | null }) | null;
  tasks?: Task[];
  tasks2?: Task2[];
  assignments?: Record<string, string>;
  answers?: Answer[];
  answers2?: Answer2[];
  drafts?: Record<string, boolean>;
  results?: ResultRow[];
  voiceCatalog?: VoiceCatalog;
  voice?: { file: string; at: number; seq?: number } | null;
  music?: MusicState;
  autoVoice?: boolean;
  demoMode?: boolean;
  network?: { lanUrl: string; demoUrl?: string; adminUrl?: string; connectUrl?: string; ip?: string; iface?: string; ssid?: string };
  version: number;
};

const LEGACY_TOKEN_KEY = "orion.token";
const tokenKey = (role: Role | null) => (role ? `orion.token.${role}` : LEGACY_TOKEN_KEY);

export const getToken = (role: Role | null = currentRole()) =>
  localStorage.getItem(tokenKey(role)) || "";
export const setToken = (token: string, role: Role | null = currentRole()) =>
  localStorage.setItem(tokenKey(role), token);
export const clearToken = (role: Role | null = currentRole()) =>
  localStorage.removeItem(tokenKey(role));

export function currentRole(): Role | null {
  const p = window.location.pathname;
  if (p.startsWith("/team")) return "team";
  if (p.startsWith("/admin")) return "admin";
  if (p.startsWith("/demo")) return "demo";
  return null;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) {
    clearToken();
    window.dispatchEvent(new Event("orion:auth"));
    throw new Error("Нужен вход");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Ошибка ${res.status}`);
  return data as T;
}

export async function login(role: Role, code: string, pin: string) {
  const data = await request<{ token: string; role: Role }>("/api/login", {
    method: "POST",
    body: JSON.stringify({ role, code, pin }),
  });
  setToken(data.token);
  return data;
}

export function fetchState() {
  return request<GameState>("/api/state");
}

export function submitAnswer(taskId: string, selections: number[]) {
  return request<{ ok: boolean; submitted: boolean; count: number }>("/api/answer", {
    method: "POST",
    body: JSON.stringify({ taskId, selections }),
  });
}

export function submitText(taskId: string, text: string) {
  return request<{ ok: boolean; submitted: boolean; text: string }>("/api/answer2", {
    method: "POST",
    body: JSON.stringify({ taskId, text }),
  });
}

export function saveDraft(text: string) {
  return request<{ ok: boolean; saved: boolean }>("/api/draft2", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export function adminAction(action: string, payload: Record<string, unknown> = {}) {
  return request<{ ok: boolean; state: GameState }>("/api/admin/action", {
    method: "POST",
    body: JSON.stringify({ action, ...payload }),
  });
}

export const fmt = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
