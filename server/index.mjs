import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const WEB_DIST = path.join(ROOT, "web", "dist");
const CONTENT = JSON.parse(
  fs.readFileSync(path.join(__dirname, "content", "stage1.json"), "utf8"),
);

const PORT = Number(process.env.PORT || 8080);
const ADMIN_PIN = process.env.ADMIN_PIN || "9999";
const DEMO_PIN = process.env.DEMO_PIN || "0000";

const state = {
  phase: "waiting", // waiting | card | reveal | results | paused
  stage: 1,
  currentCard: 0,
  currentTeamId: null,
  openToAll: true,
  timer: {
    running: false,
    duration: CONTENT.time_per_card_sec,
    remaining: CONTENT.time_per_card_sec,
    endsAt: null,
  },
  voice: null,
  voiceQueue: [],
  autoVoice: false,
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
    active: true,
  })),
  answers: {},
  version: 0,
};

const sessions = new Map();

const DATA_DIR = path.join(__dirname, "data");
fs.mkdirSync(DATA_DIR, { recursive: true });
const STATE_FILE = path.join(DATA_DIR, "state.json");

const saveState = () => {
  try {
    fs.writeFileSync(
      STATE_FILE,
      JSON.stringify(
        {
          phase: state.phase,
          currentCard: state.currentCard,
          currentTeamId: state.currentTeamId,
          openToAll: state.openToAll,
          teams: state.teams,
          answers: state.answers,
        },
        null,
        2,
      ),
    );
  } catch {}
};

const loadState = () => {
  try {
    if (!fs.existsSync(STATE_FILE)) return;
    const saved = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
    if (saved.teams?.length === state.teams.length) state.teams = saved.teams;
    if (typeof saved.currentCard === "number") state.currentCard = saved.currentCard;
    if (typeof saved.phase === "string") state.phase = saved.phase;
    if (saved.answers && typeof saved.answers === "object") state.answers = saved.answers;
    state.openToAll = saved.openToAll !== false;
    state.currentTeamId = saved.currentTeamId ?? null;
    state.timer.running = false;
    state.timer.remaining = state.timer.duration;
    state.timer.endsAt = null;
    recalcTeams();
  } catch {}
};

/* ── helpers ───────────────────────────────────────────── */

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const matches = (text, keywords = []) => {
  const t = norm(text);
  return keywords.some((k) => t.includes(norm(k)));
};

const getCard = () => CONTENT.cards[state.currentCard];

const remaining = () => {
  if (!state.timer.running || !state.timer.endsAt) return state.timer.remaining;
  return Math.max(0, Math.ceil((state.timer.endsAt - Date.now()) / 1000));
};

const bump = () => {
  state.version += 1;
};

const playCue = (id, queue = []) => {
  if (!id) return;
  state.voice = { file: `/voice/stage1/${id}.mp3`, at: Date.now() };
  state.voiceQueue = Array.isArray(queue) ? queue : [];
};

const recalcTeams = () => {
  for (const team of state.teams) {
    team.score = 0;
    team.stageScore = 0;
  }
  for (const a of Object.values(state.answers)) {
    const team = state.teams.find((t) => t.id === a.teamId);
    if (!team) continue;
    team.score += a.score;
    team.stageScore += a.score;
  }
};

const sanitizeCard = (card, role) => {
  const common = {
    id: card.id,
    no: card.no,
    type: card.type,
    difficulty: card.difficulty,
    person: card.person,
    role: card.role,
    portrait: card.portrait,
    fields: card.fields.map((f) => ({ label: f.label, value: f.value })),
    hint1: card.hint1,
    hint2: card.hint2,
    answerMode: card.answer?.mode,
    options:
      card.answer?.mode === "photo"
        ? card.answer.options.map((o) => ({ id: o.id, label: o.label }))
        : null,
  };
  if (role === "admin" || ((role === "team" || role === "demo") && state.phase === "reveal")) {
    return {
      ...common,
      fields: card.fields,
      portraitReveal: card.portraitReveal,
      reveal: card.reveal,
      answer: card.answer,
    };
  }
  return common;
};

const publicState = (role, teamId) => {
  const card = getCard();
  const key = `${card.id}:${teamId}`;
  return {
    phase: state.phase,
    stage: state.stage,
    stageTitle: CONTENT.stage,
    cardsCount: CONTENT.cards_count,
    currentCardIndex: state.currentCard,
    card: sanitizeCard(card, role),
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
      active: t.active,
    })),
    openToAll: state.openToAll,
    currentTeamId: state.currentTeamId,
    music: state.music,
    autoVoice: role === "admin" ? state.autoVoice : undefined,
    voiceCatalog: role === "admin" ? CONTENT.voiceCatalog : undefined,
    myTeam:
      role === "team"
        ? (() => {
            const t = state.teams.find((x) => x.id === teamId);
            return t ? { id: t.id, name: t.name, score: t.score, stageScore: t.stageScore } : null;
          })()
        : undefined,
    myAnswer: role === "team" ? state.answers[key] || null : undefined,
    answers:
      role === "admin"
        ? Object.values(state.answers).filter((a) => a.cardId === card.id)
        : undefined,
    voice: state.voice,
    version: state.version,
  };
};

const broadcast = () => {
  bump();
  saveState();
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

const startTimer = () => {
  state.phase = "card";
  state.timer.running = true;
  state.timer.remaining = state.timer.duration;
  state.timer.endsAt = Date.now() + state.timer.duration * 1000;
  state.music.playing = true;
  if (state.autoVoice && !state.voice) playCue(getCard().voice);
  broadcast();
};

const pauseTimer = () => {
  state.timer.remaining = remaining();
  state.timer.running = false;
  state.timer.endsAt = null;
  state.phase = "paused";
  state.music.playing = false;
  broadcast();
};

const resetTimer = () => {
  state.timer.running = false;
  state.timer.endsAt = null;
  state.timer.remaining = state.timer.duration;
  state.music.playing = false;
  broadcast();
};

const setCard = (index) => {
  state.currentCard = Math.max(0, Math.min(CONTENT.cards.length - 1, index));
  state.phase = "card";
  state.timer.running = false;
  state.timer.endsAt = null;
  state.timer.remaining = state.timer.duration;
  state.voice = null;
  state.voiceQueue = [];
  state.music.playing = false;
  if (state.autoVoice) playCue(getCard().voice);
  broadcast();
};

const reveal = () => {
  state.timer.running = false;
  state.timer.endsAt = null;
  state.timer.remaining = remaining();
  state.phase = "reveal";
  state.music.playing = false;
  if (state.autoVoice) playCue(getCard().revealVoice);
  broadcast();
};

const resetGame = () => {
  state.phase = "waiting";
  state.currentCard = 0;
  state.currentTeamId = null;
  state.openToAll = true;
  state.timer = {
    running: false,
    duration: CONTENT.time_per_card_sec,
    remaining: CONTENT.time_per_card_sec,
    endsAt: null,
  };
  state.voice = null;
  state.voiceQueue = [];
  state.autoVoice = false;
  state.music.playing = false;
  state.answers = {};
  for (const t of state.teams) {
    t.score = 0;
    t.stageScore = 0;
    t.active = true;
  }
  broadcast();
};

const scoreAnswer = (card, fieldId, text) => {
  if (!card.answer) return 0;
  if (card.answer.mode === "photo") {
    const opt = card.answer.options.find((o) => o.id === fieldId);
    return opt?.correct ? 3 : 0;
  }
  if (fieldId !== card.answer.fieldLabel) return 0;
  if (matches(text, card.answer.keywords)) return 3;
  return 1;
};

/* ── app ───────────────────────────────────────────────── */

const app = express();
app.use(express.json());
app.use("/cards", express.static(path.join(__dirname, "public", "cards")));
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
    return res.json({ token, role: "team", team: { id: team.id, name: team.name } });
  }
  if (role === "admin") {
    if (String(pin || "") !== ADMIN_PIN) return res.status(401).json({ error: "Неверный PIN администратора" });
    const token = crypto.randomUUID();
    sessions.set(token, { role: "admin" });
    return res.json({ token, role: "admin" });
  }
  if (role === "demo") {
    if (String(pin || "") !== DEMO_PIN) return res.status(401).json({ error: "Неверный PIN демо" });
    const token = crypto.randomUUID();
    sessions.set(token, { role: "demo" });
    return res.json({ token, role: "demo" });
  }
  res.status(400).json({ error: "Неизвестная роль" });
});

app.get("/api/state", auth, (req, res) => {
  res.json(publicState(req.session.role, req.session.teamId));
});

app.post("/api/answer", auth, (req, res) => {
  if (req.session.role !== "team") return res.status(403).json({ error: "Только команда" });
  const card = getCard();
  const { cardId, fieldId, text } = req.body || {};
  if (cardId && cardId !== card.id) return res.status(409).json({ error: "Карточка уже сменилась" });
  if (state.phase !== "card") return res.status(409).json({ error: "Приём ответов закрыт" });
  if (!state.openToAll && state.currentTeamId && state.currentTeamId !== req.session.teamId) {
    return res.status(403).json({ error: "Сейчас ход другой команды" });
  }
  const key = `${card.id}:${req.session.teamId}`;
  if (state.answers[key]) return res.status(409).json({ error: "Ответ уже отправлен" });
  const score = scoreAnswer(card, fieldId, text);
  state.answers[key] = {
    cardId: card.id,
    teamId: req.session.teamId,
    fieldId: fieldId || null,
    text: String(text || ""),
    score,
    status: "auto",
    at: Date.now(),
  };
  recalcTeams();
  broadcast();
  res.json({ score, status: "auto" });
});

app.post("/api/admin/action", auth, (req, res) => {
  if (req.session.role !== "admin") return res.status(403).json({ error: "Только администратор" });
  const { action, index, teamId, cardId, score, file, id, queue, track, volume, seconds } = req.body || {};
  switch (action) {
    case "start":
      startTimer();
      break;
    case "pause":
      pauseTimer();
      break;
    case "resetTimer":
      resetTimer();
      break;
    case "setDuration":
      state.timer.duration = Math.max(3, Number(seconds) || 45);
      state.timer.remaining = state.timer.duration;
      state.timer.running = false;
      state.timer.endsAt = null;
      broadcast();
      break;
    case "next":
      if (state.currentCard < CONTENT.cards.length - 1) setCard(state.currentCard + 1);
      else {
        state.phase = "results";
        state.timer.running = false;
        state.music.playing = false;
        if (state.autoVoice) {
          const r = CONTENT.voiceCatalog.results;
          playCue(r[0], r.slice(1));
        }
        broadcast();
      }
      break;
    case "prev":
      setCard(state.currentCard - 1);
      break;
    case "setCard":
      setCard(Number(index) || 0);
      break;
    case "reveal":
      reveal();
      break;
    case "reset":
      resetGame();
      break;
    case "open":
      state.openToAll = true;
      broadcast();
      break;
    case "close":
      state.openToAll = false;
      broadcast();
      break;
    case "setTurn":
      state.currentTeamId = teamId ? Number(teamId) : null;
      broadcast();
      break;
    case "manualScore": {
      const key = `${cardId}:${teamId}`;
      const existing = state.answers[key] || {
        cardId,
        teamId: Number(teamId),
        fieldId: null,
        text: "",
        status: "jury",
        at: Date.now(),
      };
      existing.score = Number(score) || 0;
      existing.status = "jury";
      state.answers[key] = existing;
      recalcTeams();
      broadcast();
      break;
    }
    case "cue":
      playCue(id, Array.isArray(queue) ? queue : []);
      broadcast();
      break;
    case "intro":
      playCue(CONTENT.voiceCatalog.intro[0], CONTENT.voiceCatalog.intro.slice(1));
      broadcast();
      break;
    case "results":
      playCue(CONTENT.voiceCatalog.results[0], CONTENT.voiceCatalog.results.slice(1));
      broadcast();
      break;
    case "cardVoice":
      playCue(getCard().voice);
      broadcast();
      break;
    case "revealVoice":
      playCue(getCard().revealVoice);
      broadcast();
      break;
    case "hint1":
      playCue(getCard().hintVoices?.[0]);
      broadcast();
      break;
    case "hint2":
      playCue(getCard().hintVoices?.[1]);
      broadcast();
      break;
    case "toggleAutoVoice":
      state.autoVoice = !state.autoVoice;
      broadcast();
      break;
    case "musicOn":
      state.music.playing = true;
      broadcast();
      break;
    case "musicOff":
      state.music.playing = false;
      broadcast();
      break;
    case "musicTrack":
      state.music.track = track || state.music.track;
      state.music.playing = true;
      broadcast();
      break;
    case "musicVolume":
      state.music.volume = Math.max(0, Math.min(1, Number(volume) || 0));
      broadcast();
      break;
    case "voice":
      state.voice = { file: `/voice/${file}`, at: Date.now() };
      state.voiceQueue = [];
      broadcast();
      break;
    default:
      return res.status(400).json({ error: "Неизвестное действие" });
  }
  res.json({ ok: true, state: publicState("admin") });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    stage: CONTENT.stage,
    cards: CONTENT.cards.length,
    teams: state.teams.length,
    phase: state.phase,
    version: state.version,
  });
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
  });

  socket.on("voice-ended", () => {
    if (!socket.data.session) return;
    if (state.voiceQueue?.length) {
      const next = state.voiceQueue.shift();
      state.voice = { file: `/voice/stage1/${next}.mp3`, at: Date.now() };
      broadcast();
    }
  });
});

setInterval(() => {
  if (!state.timer.running) return;
  if (remaining() <= 0) {
    state.timer.running = false;
    state.timer.remaining = 0;
    state.timer.endsAt = null;
    state.phase = "paused";
    state.music.playing = false;
    if (state.autoVoice) playCue("timeup");
    broadcast();
    broadcastTimer();
    return;
  }
  broadcastTimer();
}, 500);

function lanIp() {
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return "127.0.0.1";
}

loadState();

httpServer.listen(PORT, "0.0.0.0", () => {
  const ip = lanIp();
  console.log("");
  console.log("  ОРИОН · СЕРВЕР ЗАПУЩЕН");
  console.log("  ─────────────────────────────────────");
  console.log(`  Пульт:   http://localhost:${PORT}/admin`);
  console.log(`  Команда: http://localhost:${PORT}/team`);
  console.log(`  Демо:    http://localhost:${PORT}/demo`);
  console.log(`  В сети:  http://${ip}:${PORT}/team`);
  console.log("");
  console.log(`  PIN администратора: ${ADMIN_PIN}`);
  console.log(`  PIN демо:           ${DEMO_PIN}`);
  console.log("  Коды команд: PULSAR / KLINOK / VEGA / ARGO / SIRIUS / ORION");
  console.log("  PIN команд: 1111 / 2222 / 3333 / 4444 / 5555 / 6666");
  console.log("");
});
