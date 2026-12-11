export type Role = "team" | "admin" | "demo";

export type Team = {
  id: number;
  name: string;
  score: number;
  stageScore: number;
  active: boolean;
  online?: boolean;
};

export type CardField = {
  label: string;
  value: string;
  error?: string;
  correct?: string;
  explain?: string;
};

export type Card = {
  id: string;
  no: string;
  type: "text" | "photo";
  difficulty: number;
  person: { name: string; first: string; years: string };
  role: string;
  portrait: string;
  fields: CardField[];
  hint1?: string;
  hint2?: string;
  timeSec?: number;
  intercept?: boolean;
  bet?: boolean;
  answerMode: "field" | "photo";
  options?: { id: string; label: string }[];
  portraitReveal?: string | null;
  reveal?: string;
  answer?: unknown;
  voice?: string;
  revealVoice?: string;
  hintVoices?: string[];
};

export type VoiceCatalog = {
  opening?: string[];
  intro: string[];
  cards: string[];
  reveals: string[];
  scores: string[];
  timer: string[];
  results: string[];
  report: string[];
  intercepts?: string[];
  bets?: string[];
};

export type MusicState = {
  track: string;
  playing: boolean;
  volume: number;
  tracks: string[];
};

export type GameState = {
  phase: "waiting" | "card" | "paused" | "reveal" | "results";
  stage: number;
  stageTitle: string;
  cardsCount: number;
  currentCardIndex: number;
  card: Card;
  timer: { running: boolean; duration: number; remaining: number };
  teams: Team[];
  openToAll: boolean;
  currentTeamId: number | null;
  myTeam?: Team | null;
  myAnswer?: { score: number; status: string; fieldId: string | null; text: string; correct?: boolean } | null;
  answers?: { teamId: number; score: number; fieldId: string | null; text: string; status: string; correct?: boolean }[];
  hints?: { teamId: number; used: number }[];
  myHints?: number;
  intercept?: { teamId: number | null; claimed: boolean };
  bet?: { teamId: number | null; amount: number; applied: boolean; eligibleTeamId: number | null };
  eliminatedTeamId?: number | null;
  voice?: { file: string; at: number } | null;
  music?: MusicState;
  autoVoice?: boolean;
  voiceCatalog?: VoiceCatalog;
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

export function submitAnswer(cardId: string, fieldId: string, text: string) {
  return request<{ score: number; status: string }>("/api/answer", {
    method: "POST",
    body: JSON.stringify({ cardId, fieldId, text }),
  });
}

export function useHint(cardId: string, hint: 1 | 2) {
  return request<{ hint: string; used: number }>("/api/hint", {
    method: "POST",
    body: JSON.stringify({ cardId, hint }),
  });
}

export function claimIntercept(cardId: string) {
  return request<{ ok: boolean; teamId: number }>("/api/intercept", {
    method: "POST",
    body: JSON.stringify({ cardId }),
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
