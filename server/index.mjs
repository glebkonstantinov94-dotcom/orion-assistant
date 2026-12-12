import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const WEB_DIST = path.join(ROOT, "web", "dist");
const CONTENT = JSON.parse(
  fs.readFileSync(path.join(__dirname, "content", "stage1.json"), "utf8"),
);
const CONTENT2 = JSON.parse(
  fs.readFileSync(path.join(__dirname, "content", "contest2.json"), "utf8"),
);

const PORT = Number(process.env.PORT || 8080);
const ADMIN_PIN = process.env.ADMIN_PIN || "9999";
const DEMO_PIN = process.env.DEMO_PIN || "0000";
const VOICE_VERSION = "dmitry02-clean";
const RULES = CONTENT.rules;

const shuffle = (items) => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const state = {
  phase: "waiting", // waiting | rules | answering | paused | jury | results
  stage: CONTENT.stage_no,
  contest: 1, // 1 — «Исправленному верить», 2 — «Где логика?»
  assignments: {},
  answers: {},
  drafts: {}, // teamId -> текст черновика конкурса 2
  assignments1: {}, // архив конкурса 1 после перехода
  answers1: {},
  timer: {
    running: false,
    duration: RULES.answer_sec,
    remaining: RULES.answer_sec,
    endsAt: null,
  },
  reminders: { 60: false, 30: false, 10: false },
  voice: null,
  voiceQueue: [],
  autoVoice: true,
  demoMode: false,
  music: {
    track: "ambience.mp3",
    playing: false,
    volume: 0.35,
    tracks: ["ambience.mp3", "ambience-deep.mp3"],
  },
  teams: CONTENT.teams.map((t) => ({
    id: t.id,
    name: t.name,
    code: t.code,
    pin: t.pin,
    score: 0,
    stageScore: 0,
    c1: 0,
    c2: 0,
    active: true,
  })),
  version: 0,
};

const sessions = new Map();
const content = () => (state.contest === 2 ? CONTENT2 : CONTENT);
const rules = () => content().rules;
const taskById = (id) => content().tasks.find((t) => t.id === id);
const taskForTeam = (teamId) => taskById(state.assignments[teamId]);

const bump = () => {
  state.version += 1;
};

const remaining = () => {
  if (!state.timer.running || !state.timer.endsAt) return state.timer.remaining;
  return Math.max(0, Math.ceil((state.timer.endsAt - Date.now()) / 1000));
};

const playCue = (id, queue = []) => {
  if (!id) return;
  state.voice = {
    file: `/voice/stage1/${id}.mp3?v=${VOICE_VERSION}`,
    at: Date.now(),
    seq: (state.voice?.seq || 0) + 1,
  };
  state.voiceQueue = Array.isArray(queue) ? queue : [];
};

const scoreSelections = (selections, errors) => {
  const picked = [...new Set(selections.map(Number).filter((n) => Number.isInteger(n)))];
  const correct = picked.filter((n) => errors.includes(n)).length;
  const wrong = picked.length - correct;
  if (picked.length === 0) return { score: -3, correct, wrong };
  if (picked.length === 3) {
    if (correct === 3) return { score: 3, correct, wrong };
    if (correct === 2) return { score: 2, correct, wrong };
    if (correct === 1) return { score: -1, correct, wrong };
    return { score: -3, correct, wrong };
  }
  return { score: correct - wrong, correct, wrong };
};

const sanitizeTask = (task, withKey = false) => {
  if (!task) return null;
  if (state.contest === 2 || !task.person) {
    return {
      id: task.id,
      title: task.title,
      card: task.card,
      layout: task.layout,
      images: task.images,
      prompt: task.prompt,
      ...(withKey
        ? {
            answer: task.answer,
            accept: task.accept,
            partial: task.partial,
            rubric: task.rubric,
            source: task.source,
            note: task.note,
          }
        : {}),
    };
  }
  return {
    id: task.id,
    person: task.person,
    role: task.role,
    portrait: task.portrait,
    facts: task.facts.map((text, i) => ({ no: i + 1, text })),
    ...(withKey
      ? {
          errors: task.errors,
          reveal: task.reveal,
          portraitOriginal: task.portraitOriginal,
          source: task.source,
          visualError: task.visualError ?? null,
          visualLabel: task.visualLabel ?? null,
        }
      : {}),
  };
};

const assignTasks = (force = false) => {
  if (!force && Object.keys(state.assignments).length === state.teams.length) return;
  const ids = shuffle(content().tasks.map((t) => t.id));
  state.assignments = {};
  state.teams.forEach((t, i) => {
    state.assignments[t.id] = ids[i % ids.length];
  });
  state.answers = {};
  state.drafts = {};
  state.reminders = { 60: false, 30: false, 10: false };
  for (const t of state.teams) {
    t.stageScore = 0;
    if (state.contest === 1) t.c1 = 0;
    else t.c2 = 0;
    t.score = (t.c1 || 0) + (t.c2 || 0);
  }
};

const recalcTeams = () => {
  for (const t of state.teams) {
    t.stageScore = state.answers[t.id]?.score ?? 0;
    if (state.contest === 2) t.c2 = t.stageScore;
    else t.c1 = t.stageScore;
    t.score = (t.c1 || 0) + (t.c2 || 0);
  }
};

const computeResults = () => {
  const sourceTeams = state.demoMode
    ? state.teams.filter((t) => state.answers[t.id]?.submittedAt)
    : state.teams;

  if (state.contest === 2) {
    const rows = sourceTeams.map((t) => {
      const task = taskForTeam(t.id);
      const a = state.answers[t.id];
      const score = a?.score ?? 0;
      return {
        teamId: t.id,
        name: t.name,
        taskId: task?.id || null,
        title: task?.title || null,
        text: a?.text || "",
        score,
        total: (t.c1 || 0) + score,
        submitted: Boolean(a?.submittedAt),
        status: a?.status || "waiting",
      };
    });
    rows.sort((a, b) => b.score - a.score || b.total - a.total || a.teamId - b.teamId);
    rows.forEach((r, i) => {
      r.place = i + 1;
    });
    return rows;
  }

  const rows = sourceTeams.map((t) => {
    const task = taskForTeam(t.id);
    const a = state.answers[t.id];
    const selections = a?.selections || [];
    const errors = task?.errors || [];
    const score = a ? a.score : -3;
    return {
      teamId: t.id,
      name: t.name,
      taskId: task?.id || null,
      person: task?.person?.name || null,
      selections,
      errors,
      score,
      total: score,
      submitted: Boolean(a?.submittedAt),
    };
  });
  rows.sort((a, b) => b.score - a.score || a.teamId - b.teamId);
  rows.forEach((r, i) => {
    r.place = i + 1;
  });
  return rows;
};

const publicState = (role, teamId) => {
  const task = role === "team" ? taskForTeam(teamId) : null;
  const answer = role === "team" ? state.answers[teamId] || null : null;
  const base = {
    phase: state.phase,
    stage: state.contest === 2 ? CONTENT2.stage_no : CONTENT.stage_no,
    contest: state.contest,
    stageTitle: content().stage,
    rules:
      state.contest === 2
        ? {
            facts: 0,
            choose: 0,
            answerSec: CONTENT2.rules.answer_sec,
            contestMin: CONTENT2.rules.contest_min,
            imagesMin: CONTENT2.rules.images_min,
            imagesMax: CONTENT2.rules.images_max,
            answerMax: CONTENT2.rules.answer_max,
            maxScore: CONTENT2.rules.max_score,
          }
        : {
            facts: RULES.facts,
            choose: RULES.choose,
            answerSec: RULES.answer_sec,
            contestMin: RULES.contest_min,
          },
    timer: {
      running: state.timer.running,
      duration: state.timer.duration,
      remaining: remaining(),
    },
    teams: state.teams.map((t) => ({
      id: t.id,
      name: t.name,
      score: t.score,
      stageScore: t.stageScore,
      c1: t.c1,
      c2: t.c2,
      active: t.active,
      submitted: Boolean(state.answers[t.id]?.submittedAt),
      online:
        role === "admin"
          ? [...io.sockets.sockets.values()].some(
              (s) => s.data.session?.role === "team" && s.data.session.teamId === t.id,
            )
          : undefined,
    })),
    music: state.music,
    voice: state.voice,
    autoVoice: role === "admin" ? state.autoVoice : undefined,
    demoMode: state.demoMode,
    version: state.version,
  };

  if (role === "team") {
    const team = state.teams.find((t) => t.id === teamId);
    const result = state.phase === "results" ? computeResults().find((r) => r.teamId === teamId) : null;
    return {
      ...base,
      myTeam: team
        ? { id: team.id, name: team.name, score: team.score, stageScore: team.stageScore, c1: team.c1, c2: team.c2 }
        : null,
      myTask: state.contest === 1 && task ? sanitizeTask(task, state.phase === "results") : null,
      myTask2: state.contest === 2 && task ? sanitizeTask(task, state.phase === "results") : null,
      myAnswer:
        state.contest === 1 && answer
          ? {
              taskId: answer.taskId,
              selections: answer.selections,
              submittedAt: answer.submittedAt,
              score: state.phase === "results" ? answer.score : undefined,
            }
          : null,
      myAnswer2:
        state.contest === 2 && answer
          ? {
              taskId: answer.taskId,
              text: answer.text || "",
              submittedAt: answer.submittedAt,
              score: state.phase === "results" ? answer.score : undefined,
            }
          : null,
      myDraft: state.contest === 2 ? state.drafts[teamId] || "" : undefined,
      myResult:
        state.contest === 1 && result
          ? {
              ...result,
              task: task ? sanitizeTask(task, true) : null,
            }
          : null,
      myResult2:
        state.contest === 2 && result
          ? {
              ...result,
              task: task ? sanitizeTask(task, true) : null,
            }
          : null,
    };
  }

  if (role === "admin") {
    return {
      ...base,
      tasks: state.contest === 1 ? CONTENT.tasks.map((t) => sanitizeTask(t, true)) : [],
      answers: state.contest === 1 ? Object.values(state.answers) : [],
      tasks2: state.contest === 2 ? CONTENT2.tasks.map((t) => sanitizeTask(t, true)) : [],
      answers2: state.contest === 2 ? Object.values(state.answers) : [],
      drafts:
        state.contest === 2
          ? Object.fromEntries(
              Object.entries(state.drafts).map(([id, text]) => [id, Boolean(String(text).trim())]),
            )
          : {},
      assignments: state.assignments,
      results: computeResults(),
      voiceCatalog: CONTENT.voiceCatalog,
      network: {
        lanUrl: `${baseUrl()}/team`,
        demoUrl: `${baseUrl()}/demo`,
        adminUrl: `${baseUrl()}/admin`,
        connectUrl: `${baseUrl()}/connect`,
        ip: lanInfo().ip,
        iface: lanInfo().iface,
        ssid: lanInfo().ssid,
      },
    };
  }

  // demo: big screen. No keys, no task text.
  return {
    ...base,
    results:
      state.phase === "results"
        ? computeResults().map((r) => ({
            teamId: r.teamId,
            name: r.name,
            place: r.place,
            score: r.score,
            total: r.total,
          }))
        : [],
  };
};

const broadcast = () => {
  bump();
  for (const socket of io.sockets.sockets.values()) {
    const s = socket.data.session;
    if (!s) continue;
    socket.emit("state", publicState(s.role, s.teamId));
  }
};

const broadcastTimer = () => {
  io.emit("timer", {
    running: state.timer.running,
    remaining: remaining(),
    duration: state.timer.duration,
    phase: state.phase,
  });
};

const stopTimer = () => {
  state.timer.running = false;
  state.timer.endsAt = null;
  state.timer.remaining = remaining();
  state.music.playing = false;
};

const resetTimer = () => {
  state.timer.running = false;
  state.timer.endsAt = null;
  const sec = rules().answer_sec;
  state.timer.duration = sec;
  state.timer.remaining = sec;
  state.reminders = { 60: false, 30: false, 10: false };
  state.music.playing = false;
};

const startContest = () => {
  if (state.phase === "results") return;
  if (Object.keys(state.assignments).length !== state.teams.length) assignTasks();
  const sec = rules().answer_sec;
  state.phase = "answering";
  state.timer.duration = sec;
  state.timer.remaining = sec;
  state.timer.endsAt = Date.now() + sec * 1000;
  state.timer.running = true;
  state.reminders = { 60: false, 30: false, 10: false };
  state.music.playing = true;
  if (state.contest === 1 && state.autoVoice) playCue("c1_start");
  broadcast();
};

const pauseContest = () => {
  if (state.phase !== "answering") return;
  state.timer.remaining = remaining();
  state.timer.running = false;
  state.timer.endsAt = null;
  state.phase = "paused";
  state.music.playing = false;
  broadcast();
};

const resumeContest = () => {
  if (state.phase !== "paused") return;
  state.phase = "answering";
  state.timer.running = true;
  state.timer.endsAt = Date.now() + Math.max(1, state.timer.remaining) * 1000;
  state.music.playing = true;
  broadcast();
};

const autosaveContest2 = () => {
  if (state.contest !== 2) return;
  for (const t of state.teams) {
    if (state.answers[t.id]) continue;
    const text = String(state.drafts[t.id] || "").trim();
    state.answers[t.id] = {
      teamId: t.id,
      taskId: state.assignments[t.id],
      text,
      score: 0,
      submittedAt: text ? Date.now() : null,
      status: text ? "autosaved" : "timeout",
    };
  }
  state.drafts = {};
  recalcTeams();
};

const finishContest = () => {
  if (state.phase === "results") return;
  if (Object.keys(state.assignments).length !== state.teams.length) assignTasks();
  stopTimer();
  if (state.contest === 2) {
    autosaveContest2();
  } else {
    for (const t of state.teams) {
      if (!state.answers[t.id]) {
        state.answers[t.id] = {
          teamId: t.id,
          taskId: state.assignments[t.id],
          selections: [],
          score: -3,
          correct: 0,
          wrong: 0,
          submittedAt: null,
          status: "timeout",
        };
      }
    }
    recalcTeams();
  }
  state.phase = "results";
  if (state.contest === 1 && state.autoVoice) {
    playCue(CONTENT.voiceCatalog.results[0], CONTENT.voiceCatalog.results.slice(1));
  }
  broadcast();
};

const nextContest = () => {
  if (state.contest !== 1 || state.phase !== "results") return;
  state.assignments1 = state.assignments;
  state.answers1 = state.answers;
  state.contest = 2;
  state.phase = "waiting";
  state.assignments = {};
  state.answers = {};
  state.drafts = {};
  resetTimer();
  assignTasks(true);
  broadcast();
};

const resetGame = () => {
  state.phase = "waiting";
  state.contest = 1;
  state.assignments = {};
  state.answers = {};
  state.drafts = {};
  state.assignments1 = {};
  state.answers1 = {};
  resetTimer();
  state.voice = null;
  state.voiceQueue = [];
  state.autoVoice = true;
  state.demoMode = false;
  for (const t of state.teams) {
    t.score = 0;
    t.stageScore = 0;
    t.c1 = 0;
    t.c2 = 0;
    t.active = true;
  }
  broadcast();
};

/* ── app ───────────────────────────────────────────────── */

const app = express();
app.use(express.json());
app.use("/cards", express.static(path.join(__dirname, "public", "cards")));
app.use("/contest2", express.static(path.join(__dirname, "public", "contest2")));
app.use("/voice", express.static(path.join(__dirname, "public", "voice")));
app.use("/music", express.static(path.join(__dirname, "public", "music")));

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });

const auth = (req, res, next) => {
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const session = sessions.get(token);
  if (!session) return res.status(401).json({ error: "Нужен вход" });
  req.session = session;
  next();
};

app.post("/api/login", (req, res) => {
  const { role, code, pin } = req.body || {};
  if (role === "team") {
    const team = state.teams.find(
      (t) => t.code?.toLowerCase() === String(code || "").toLowerCase() && t.pin === String(pin || ""),
    );
    if (!team) return res.status(401).json({ error: "Неверный код команды или PIN" });
    const token = crypto.randomUUID();
    sessions.set(token, { role: "team", teamId: team.id });
    broadcast();
    return res.json({ token, role: "team", team: { id: team.id, name: team.name } });
  }
  if (role === "admin") {
    if (String(pin || "") !== ADMIN_PIN) return res.status(401).json({ error: "Неверный PIN администратора" });
    const token = crypto.randomUUID();
    sessions.set(token, { role: "admin" });
    broadcast();
    return res.json({ token, role: "admin" });
  }
  if (role === "demo") {
    if (String(pin || "") !== DEMO_PIN) return res.status(401).json({ error: "Неверный PIN демо" });
    const token = crypto.randomUUID();
    sessions.set(token, { role: "demo" });
    broadcast();
    return res.json({ token, role: "demo" });
  }
  res.status(400).json({ error: "Неизвестная роль" });
});

app.get("/api/state", auth, (req, res) => {
  res.json(publicState(req.session.role, req.session.teamId));
});

app.post("/api/answer", auth, (req, res) => {
  if (req.session.role !== "team") return res.status(403).json({ error: "Только команда" });
  if (state.phase !== "answering") return res.status(409).json({ error: "Приём ответов закрыт" });
  const teamId = req.session.teamId;
  const task = taskForTeam(teamId);
  if (!task) return res.status(409).json({ error: "Задание ещё не выдано" });
  const body = req.body || {};
  if (body.taskId && body.taskId !== task.id) {
    return res.status(409).json({ error: "Задание уже сменилось" });
  }
  if (state.answers[teamId]) return res.status(409).json({ error: "Ответ уже отправлен" });
  const raw = Array.isArray(body.selections) ? body.selections : [];
  const selections = [...new Set(raw.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= RULES.facts))];
  if (selections.length > RULES.choose) {
    return res.status(400).json({ error: `Можно выбрать не больше ${RULES.choose}` });
  }
  const { score, correct, wrong } = scoreSelections(selections, task.errors);
  state.answers[teamId] = {
    teamId,
    taskId: task.id,
    selections,
    score,
    correct,
    wrong,
    submittedAt: Date.now(),
    status: "auto",
  };
  recalcTeams();
  broadcast();
  res.json({ ok: true, submitted: true, count: selections.length });
});

app.post("/api/answer2", auth, (req, res) => {
  if (req.session.role !== "team") return res.status(403).json({ error: "Только команда" });
  if (state.contest !== 2) return res.status(409).json({ error: "Конкурс 2 не идёт" });
  if (state.phase !== "answering") return res.status(409).json({ error: "Приём ответов закрыт" });
  const teamId = req.session.teamId;
  const task = taskForTeam(teamId);
  if (!task) return res.status(409).json({ error: "Задание ещё не выдано" });
  if (state.answers[teamId]) return res.status(409).json({ error: "Ответ уже отправлен" });
  const body = req.body || {};
  if (body.taskId && body.taskId !== task.id) {
    return res.status(409).json({ error: "Задание уже сменилось" });
  }
  const text = String(body.text || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, CONTENT2.rules.answer_max);
  if (text.length < 2) return res.status(400).json({ error: "Введите ответ" });
  state.answers[teamId] = {
    teamId,
    taskId: task.id,
    text,
    score: 0,
    submittedAt: Date.now(),
    status: "pending",
  };
  delete state.drafts[teamId];
  recalcTeams();
  broadcast();
  res.json({ ok: true, submitted: true, text });
});

app.post("/api/draft2", auth, (req, res) => {
  if (req.session.role !== "team") return res.status(403).json({ error: "Только команда" });
  if (state.contest !== 2) return res.status(409).json({ error: "Конкурс 2 не идёт" });
  if (state.phase !== "answering") return res.status(409).json({ error: "Приём ответов закрыт" });
  const teamId = req.session.teamId;
  if (state.answers[teamId]) return res.status(409).json({ error: "Ответ уже отправлен" });
  const text = String((req.body || {}).text || "").slice(0, CONTENT2.rules.answer_max);
  state.drafts[teamId] = text;
  res.json({ ok: true, saved: true });
});

app.post("/api/admin/action", auth, (req, res) => {
  if (req.session.role !== "admin") return res.status(403).json({ error: "Только администратор" });
  const { action, teamId, score, id, queue, track, volume, force } = req.body || {};
  switch (action) {
    case "opening":
      state.phase = "waiting";
      resetTimer();
      if (state.contest === 1 && state.autoVoice) {
        playCue(CONTENT.voiceCatalog.opening[0], CONTENT.voiceCatalog.opening.slice(1));
      }
      break;
    case "rules":
      state.phase = "rules";
      resetTimer();
      if (state.contest === 1 && state.autoVoice) {
        playCue(CONTENT.voiceCatalog.rules[0], CONTENT.voiceCatalog.rules.slice(1));
      }
      break;
    case "start":
      startContest();
      break;
    case "pause":
      pauseContest();
      break;
    case "resume":
      resumeContest();
      break;
    case "finish":
      finishContest();
      break;
    case "nextContest":
      nextContest();
      break;
    case "reset":
      resetGame();
      break;
    case "shuffle":
      if (state.phase !== "waiting" && state.phase !== "rules") {
        return res.status(409).json({ error: "Пережеребьевать можно только до старта" });
      }
      assignTasks(true);
      break;
    case "overrideScore": {
      if (state.contest !== 1) return res.status(409).json({ error: "Для конкурса 2 — оценка 6 / 3 / 0" });
      const tid = Number(teamId);
      const team = state.teams.find((t) => t.id === tid);
      if (!team) return res.status(400).json({ error: "Нет такой команды" });
      const existing = state.answers[tid];
      state.answers[tid] = {
        teamId: tid,
        taskId: existing?.taskId || state.assignments[tid],
        selections: existing?.selections || [],
        score: Number(score) || 0,
        correct: existing?.correct || 0,
        wrong: existing?.wrong || 0,
        submittedAt: existing?.submittedAt || null,
        status: "jury",
      };
      recalcTeams();
      break;
    }
    case "overrideScore2": {
      const tid = Number(teamId);
      const team = state.teams.find((t) => t.id === tid);
      if (!team) return res.status(400).json({ error: "Нет такой команды" });
      const val = Number(score);
      if (![0, 3, 6].includes(val)) return res.status(400).json({ error: "Балл: 0, 3 или 6" });
      const existing = state.answers[tid];
      if (val !== 0 && !String(existing?.text || "").trim()) {
        return res.status(400).json({ error: "У команды нет текста ответа" });
      }
      state.answers[tid] = {
        teamId: tid,
        taskId: existing?.taskId || state.assignments[tid],
        text: existing?.text || "",
        score: val,
        submittedAt: existing?.submittedAt || null,
        status: "jury",
      };
      recalcTeams();
      break;
    }
    case "cue":
      playCue(id, Array.isArray(queue) ? queue : []);
      break;
    case "voiceStop":
      state.voice = null;
      state.voiceQueue = [];
      break;
    case "toggleAutoVoice":
      state.autoVoice = !state.autoVoice;
      break;
    case "toggleDemoMode":
      state.demoMode = !state.demoMode;
      break;
    case "musicOn":
      state.music.playing = true;
      break;
    case "musicOff":
      state.music.playing = false;
      break;
    case "musicTrack":
      state.music.track = track || state.music.track;
      state.music.playing = true;
      break;
    case "musicVolume":
      state.music.volume = Math.max(0, Math.min(1, Number(volume) || 0));
      break;
    default:
      return res.status(400).json({ error: "Неизвестное действие" });
  }
  broadcast();
  res.json({ ok: true, state: publicState("admin") });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    stage: content().stage,
    contest: state.contest,
    tasks: content().tasks.length,
    teams: state.teams.length,
    phase: state.phase,
    version: state.version,
  });
});

const QR_KINDS = { team: "/team", demo: "/demo", admin: "/admin" };

app.get("/qr/:kind.png", (req, res) => {
  const suffix = QR_KINDS[req.params.kind];
  if (!suffix) return res.status(404).json({ error: "Нет такого QR" });
  const url = `${baseUrl()}${suffix}`;
  try {
    const png = execFileSync(
      "qrencode",
      ["-t", "PNG", "-o", "-", "-s", "8", "-m", "2", url],
      { maxBuffer: 8 * 1024 * 1024 },
    );
    res.set("Cache-Control", "no-store").type("png").send(png);
  } catch {
    res.status(503).json({ error: "QR недоступен: установите qrencode" });
  }
});

app.get("/connect", (_req, res) => {
  res.type("html").send(connectPage(baseUrl()));
});

app.use(express.static(WEB_DIST));
app.get("*", (_req, res) => {
  const index = path.join(WEB_DIST, "index.html");
  if (fs.existsSync(index)) return res.sendFile(index);
  res.status(503).send("Соберите клиент: cd web && npm run build");
});

io.on("connection", (socket) => {
  socket.on("join", ({ token }) => {
    const session = sessions.get(token);
    if (!session) return;
    socket.data.session = session;
    socket.emit("state", publicState(session.role, session.teamId));
    broadcast();
  });

  socket.on("disconnect", () => {
    if (socket.data.session) broadcast();
  });

  socket.on("voice-ended", () => {
    if (!socket.data.session) return;
    if (state.voiceQueue?.length) {
      const next = state.voiceQueue.shift();
      state.voice = {
        file: `/voice/stage1/${next}.mp3?v=${VOICE_VERSION}`,
        at: Date.now(),
        seq: (state.voice?.seq || 0) + 1,
      };
      broadcast();
    }
  });
});

setInterval(() => {
  if (!state.timer.running) return;
  const rem = remaining();
  if (rem <= 0) {
    state.timer.running = false;
    state.timer.remaining = 0;
    state.timer.endsAt = null;
    state.music.playing = false;
    if (state.contest === 2) {
      state.phase = "jury";
      autosaveContest2();
    } else {
      state.phase = "paused";
      if (state.autoVoice) playCue(CONTENT.voiceCatalog.timer["0"]);
    }
    broadcast();
    broadcastTimer();
    return;
  }
  let voiceChanged = false;
  if (state.contest === 1 && state.autoVoice) {
    if (rem <= 60 && !state.reminders[60]) {
      state.reminders[60] = true;
      playCue(CONTENT.voiceCatalog.timer["60"]);
      voiceChanged = true;
    }
    if (rem <= 30 && !state.reminders[30]) {
      state.reminders[30] = true;
      playCue(CONTENT.voiceCatalog.timer["30"]);
      voiceChanged = true;
    }
    if (rem <= 10 && !state.reminders[10]) {
      state.reminders[10] = true;
      playCue(CONTENT.voiceCatalog.timer["10"]);
      voiceChanged = true;
    }
  }
  if (voiceChanged) broadcast();
  else broadcastTimer();
}, 500);


function connectPage(base) {
  const stamp = Date.now();
  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Подключение · Царь горы</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;background:#03060d;color:#eef3fb;font-family:'Liberation Sans',sans-serif;
    background-image:radial-gradient(900px 600px at 80% 0%,rgba(64,150,190,.16),transparent 60%),radial-gradient(700px 500px at 5% 100%,rgba(210,160,80,.10),transparent 60%);
    display:flex;align-items:center;justify-content:center;padding:40px}
  .wrap{width:min(1200px,100%)}
  .kicker{font:700 13px 'Liberation Mono',monospace;letter-spacing:.22em;text-transform:uppercase;color:#e8b85c}
  h1{font:700 46px 'Montserrat',sans-serif;letter-spacing:-.02em;margin-top:8px}
  .sub{color:#9aa8bf;font-size:18px;margin-top:8px;line-height:1.45}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:30px}
  .card{background:rgba(10,20,36,.78);border:1px solid rgba(93,128,170,.35);border-radius:18px;padding:24px;display:flex;gap:22px;align-items:center}
  .card img{width:190px;height:190px;border-radius:12px;background:#fff;padding:8px;flex:0 0 190px}
  .label{font:700 11px 'Liberation Mono',monospace;letter-spacing:.18em;text-transform:uppercase;color:#7ad8e8}
  .role{font:700 28px 'Montserrat',sans-serif;margin-top:6px}
  .url{display:inline-block;margin-top:12px;padding:10px 14px;border:1px solid rgba(232,184,92,.45);border-radius:10px;
    color:#f7d792;font:600 17px 'Liberation Mono',monospace;word-break:break-all;text-decoration:none}
  .hint{color:#9aa8bf;font-size:15px;line-height:1.45;margin-top:12px}
  .admin{margin-top:22px;color:#9aa8bf;font-size:16px}
  .admin a{color:#f7d792;text-decoration:none;font-family:'Liberation Mono',monospace}
  .note{margin-top:24px;padding:16px 18px;border-left:2px solid #e8b85c;background:rgba(232,184,92,.06);
    color:#c8d3e3;font-size:16px;line-height:1.5;border-radius:0 10px 10px 0}
  @media (max-width:900px){.grid{grid-template-columns:1fr}.card{flex-direction:column;align-items:flex-start}.card img{width:160px;height:160px;flex-basis:160px}}
</style></head>
<body><div class="wrap">
  <div class="kicker">ЦАРЬ ГОРЫ · ПОДКЛЮЧЕНИЕ</div>
  <h1>ОДНА WI-FI · ТРИ ЭКРАНА</h1>
  <div class="sub">Сеть: <b>${lanInfo().ssid || "—"}</b> · интерфейс <b>${lanInfo().iface || "—"}</b> · IP <b>${lanInfo().ip}</b>.<br>Открывайте ссылки на устройствах в этой же сети. <b>localhost</b> работает только на серверном ноутбуке.</div>

  <div class="grid">
    <div class="card">
      <img src="/qr/team.png?v=${stamp}" alt="QR команды" onerror="this.style.display='none'">
      <div>
        <div class="label">КОМАНДЫ</div>
        <div class="role">Экран команды</div>
        <a class="url" href="${base}/team">${base}/team</a>
        <div class="hint">Вход: код команды + PIN.<br>ПУЛЬСАР 1111 · КЛИНОК 2222 · ВЕГА 3333 · АРГО 4444 · СИРИУС 5555 · ОРИОН 6666 · АВРОРА 7777 · МЕРКУРИЙ 8888.</div>
      </div>
    </div>

    <div class="card">
      <img src="/qr/demo.png?v=${stamp}" alt="QR демо" onerror="this.style.display='none'">
      <div>
        <div class="label">ЗАЛ</div>
        <div class="role">Демо-экран</div>
        <a class="url" href="${base}/demo">${base}/demo</a>
        <div class="hint">Вход: PIN 0000.<br>Открывать на проекторе или большом экране.</div>
      </div>
    </div>
  </div>

  <div class="admin">Пульт: <a href="${base}/admin">${base}/admin</a> · PIN 9999</div>

  <div class="note">Если устройство не открывает страницу — проверьте, что оно в той же сети, и что ноутбук не спит.
    На хот-споте телефона устройства иногда изолированы друг от друга; тогда нужен обычный Wi-Fi-роутер.
    Адрес определяется автоматически при каждом открытии страницы; если сеть сменилась, просто обновите её.</div>
</div></body></html>`;
}

let netCache = { at: 0, info: null };

function pickLan() {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const [name, list] of Object.entries(nets)) {
    for (const net of list || []) {
      if (net.family !== "IPv4" || net.internal) continue;
      if (net.address.startsWith("169.254.")) continue;
      candidates.push({ name, address: net.address });
    }
  }
  const wifi = candidates.find((c) => /^(wl|wlan|wi-?fi)/i.test(c.name));
  const eth = candidates.find((c) => /^(en|eth)/i.test(c.name));
  const real = candidates.find((c) => !/^(docker|veth|br-|virbr|tun|tap|wg|zt|lo)/i.test(c.name));
  return wifi || eth || real || candidates[0] || null;
}

function ssidFor(iface) {
  if (!iface) return "";
  try {
    const out = execFileSync("nmcli", ["-t", "-f", "GENERAL.CONNECTION", "dev", "show", iface], {
      encoding: "utf8",
    });
    const line = out.split("\n").find((l) => l.startsWith("GENERAL.CONNECTION:"));
    if (line) return line.slice("GENERAL.CONNECTION:".length).trim();
  } catch {}
  try {
    const out = execFileSync("iw", ["dev", iface, "link"], { encoding: "utf8" });
    const m = out.match(/SSID:\s*(.+)/);
    if (m) return m[1].trim();
  } catch {}
  return "";
}

function lanInfo() {
  if (Date.now() - netCache.at < 5000 && netCache.info) return netCache.info;
  const picked = pickLan();
  const info = {
    ip: picked?.address || "127.0.0.1",
    iface: picked?.name || "",
    ssid: picked ? ssidFor(picked.name) : "",
  };
  netCache = { at: Date.now(), info };
  return info;
}

function lanIp() {
  return lanInfo().ip;
}

const baseUrl = () => `http://${lanIp()}:${PORT}`;

httpServer.listen(PORT, "0.0.0.0", () => {
  const net = lanInfo();
  const ip = net.ip;
  console.log("");
  console.log("  ОРИОН · СЕРВЕР ЗАПУЩЕН");
  console.log("  ─────────────────────────────────────");
  console.log(`  Пульт:   http://localhost:${PORT}/admin`);
  console.log(`  Команда: http://localhost:${PORT}/team`);
  console.log(`  Демо:    http://localhost:${PORT}/demo`);
  console.log(`  В сети:  http://${ip}:${PORT}/team`);
  console.log(`  Сеть:    ${net.ssid || "—"} (${net.iface || "—"})`);
  console.log(`  Ссылки:  http://${ip}:${PORT}/connect`);
  console.log("");
  console.log(`  PIN администратора: ${ADMIN_PIN}`);
  console.log(`  PIN демо:           ${DEMO_PIN}`);
  console.log(`  Команд: ${state.teams.length}; заданий: ${CONTENT.tasks.length} + ${CONTENT2.tasks.length}`);
  console.log("");
});
