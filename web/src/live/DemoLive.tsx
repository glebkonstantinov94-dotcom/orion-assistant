import { useEffect, useRef, useState } from "react";
import { Chip, Panel, TopBar } from "../components/ui";
import { fmt, type GameState } from "./api";
import { useLive } from "./useLive";
import Holo from "./Holo";

function ScoreStrip({ state }: { state: GameState }) {
  const teams = [...state.teams].sort((a, b) => b.score - a.score);
  return (
    <div className="live-demo-scores">
      {teams.map((t, i) => (
        <Chip key={t.id} n={i + 1} name={t.name} score={t.score} />
      ))}
    </div>
  );
}

function DemoWaiting({ state, speaking }: { state: GameState; speaking: boolean }) {
  return (
    <>
      <TopBar
        kicker="ПРЯМОЙ ЭФИР · ЭТАП 1"
        title="ИСПРАВЛЕННОМУ ВЕРИТЬ"
        subtitle="Ожидание старта"
        timer="00:45"
        timerLabel="ДО КОНЦА ДЕЛА"
      />
      <div className="live-demo-intro">
        <div className="live-demo-intro-text">
          <div className="title title--hero">
            ЦАРЬ
            <br />
            ГОРЫ <span className="gold">2.0</span>
          </div>
          <div className="opening-sub">ЭКСПЕДИЦИЯ ∞</div>
          <div className="live-demo-chips">
            {state.teams.map((t) => (
              <Chip key={t.id} n={t.id} name={t.name} score={t.score} />
            ))}
          </div>
        </div>
        <div className="live-demo-holo">
          <Holo mode={speaking ? "speaking" : "idle"} height={520} />
          <div className="live-demo-holo-label">
            {speaking ? "ОРИОН ГОВОРИТ" : "ОРИОН НА СВЯЗИ"}
          </div>
        </div>
      </div>
      <ScoreStrip state={state} />
    </>
  );
}

function DemoCard({ state, timer }: { state: GameState; timer: { remaining: number } }) {
  const card = state.card;
  const revealed = state.phase === "reveal";
  return (
    <>
      <TopBar
        kicker={`ЭТАП 1 · ДЕЛО ${card.no} / 08`}
        title="ИСПРАВЛЕННОМУ ВЕРИТЬ"
        subtitle={`${card.person.first}${card.person.years ? ` · ${card.person.years}` : ""}`}
        timer={fmt(timer.remaining)}
        timerLabel={revealed ? "РАСКРЫТИЕ" : "ДО КОНЦА ДЕЛА"}
        total={state.cardsCount}
        current={state.currentCardIndex + 1}
      />
      <div className="case-grid">
        <Panel className="portrait-panel">
          <img
            className="live-portrait"
            src={revealed && card.portraitReveal ? card.portraitReveal : card.portrait}
            alt={card.person.name}
          />
          <div className="portrait-caption">
            <span className="label">{card.person.name.toUpperCase()}</span>
            <span className="label">{card.no} / 08</span>
          </div>
        </Panel>
        <Panel className="case-dossier">
          <div className="label">
            {revealed
              ? "РАСКРЫТИЕ · ЧТО БЫЛО НЕ ТАК"
              : card.intercept
                ? "ПЕРЕХВАТ · 30 СЕКУНД · 1 БАЛЛ"
                : card.bet
                  ? `СТАВКА · ${state.bet?.amount || 0} Б.`
                  : "КАРТОЧКА · ОДНА ОШИБКА"}
          </div>
          <h1 className="case-name">{card.person.name.toUpperCase()}</h1>
          <div className="case-sub">{card.role}</div>
          <div className="case-fields live-demo-fields">
            {card.fields.map((f) => (
              <div key={f.label} className={`field${revealed && f.error ? " field--wrong" : ""}`}>
                <div className="label">{f.label}</div>
                <div className={`field-value${revealed && f.error ? " live-wrong-value" : ""}`}>
                  {f.value}
                </div>
                {revealed && f.error && <div className="live-correct">Верно: {f.correct}</div>}
              </div>
            ))}
          </div>
          {revealed && (
            <div className="why live-demo-why">
              <div className="label">ПОЧЕМУ</div>
              <div className="value">{card.reveal}</div>
            </div>
          )}
          {revealed && <div className="stamp reveal-stamp">ИСПРАВЛЕННОМУ ВЕРИТЬ</div>}
        </Panel>
      </div>
      <ScoreStrip state={state} />
    </>
  );
}

function DemoResults({ state }: { state: GameState }) {
  const teams = [...state.teams].sort((a, b) => b.stageScore - a.stageScore);
  const max = Math.max(1, ...teams.map((t) => t.stageScore));
  const eliminated = state.eliminatedTeamId ?? teams[teams.length - 1]?.id;
  return (
    <>
      <TopBar
        kicker="ИТОГИ ЭТАПА 1"
        title="ТАБЛО ЭКИПАЖЕЙ"
        subtitle="Экипаж с меньшим результатом покидает экспедицию"
        right={<div className="score-ghost">01</div>}
      />
      <div className="score-rows">
        {teams.map((t, i) => (
          <div
            key={t.id}
            className={`score-row${t.id === eliminated ? " score-row--elim" : ""}`}
          >
            <div className="score-rank">{String(i + 1).padStart(2, "0")}</div>
            <div className="score-name">{t.name}</div>
            <div className="score-total">
              <b>{t.stageScore}</b>
              <span className="label">ЭТАП</span>
            </div>
            <div className="score-bar">
              <i style={{ width: `${(t.stageScore / max) * 100}%` }} />
            </div>
            <div className="score-note">{t.id === eliminated ? "ПОКИДАЕТ ЭКСПЕДИЦИЮ" : ""}</div>
          </div>
        ))}
      </div>
    </>
  );
}

export function DemoLive() {
  const { state, timer, connected, voiceEnded } = useLive();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!state?.voice?.file) {
      audioRef.current?.pause();
      setSpeaking(false);
      return;
    }
    audioRef.current?.pause();
    setSpeaking(true);
    const audio = new Audio(state.voice.file);
    audioRef.current = audio;
    audio.onended = () => {
      setSpeaking(false);
      voiceEnded();
    };
    audio.onerror = () => setSpeaking(false);
    audio.play().catch(() => setSpeaking(false));
    return () => audio.pause();
  }, [state?.voice?.at]);

  useEffect(() => {
    const m = state?.music;
    if (!m) return;
    if (!musicRef.current) {
      const audio = new Audio();
      audio.loop = true;
      musicRef.current = audio;
    }
    const audio = musicRef.current;
    const src = `/music/${m.track}`;
    if (!audio.src.includes(src)) audio.src = src;
    audio.volume = Math.max(0, Math.min(1, speaking ? 0.1 : m.volume));
    if (m.playing) audio.play().catch(() => {});
    else audio.pause();
  }, [state?.music?.track, state?.music?.playing, state?.music?.volume, speaking]);

  useEffect(() => {
    return () => {
      musicRef.current?.pause();
      audioRef.current?.pause();
    };
  }, []);

  if (!state) return <div className="live-loading">Подключение к серверу…</div>;

  return (
    <>
      <div className={`live-connection${connected ? "" : " live-connection--off"}`}>
        {connected ? "СВЯЗЬ ОТКРЫТА" : "НЕТ СВЯЗИ"}
      </div>
      {state.phase === "waiting" ? (
        <DemoWaiting state={state} speaking={speaking} />
      ) : state.phase === "results" ? (
        <DemoResults state={state} />
      ) : (
        <DemoCard state={state} timer={timer} />
      )}
    </>
  );
}
