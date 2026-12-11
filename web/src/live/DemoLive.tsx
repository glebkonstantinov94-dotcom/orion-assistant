import { useEffect, useRef, useState } from "react";
import { Chip, TopBar } from "../components/ui";
import { fmt, type GameState } from "./api";
import { DemoContest2 } from "./DemoContest2";
import { useLive } from "./useLive";
import Holo from "./Holo";

function ScoreStrip({ state }: { state: GameState }) {
  const teams = [...state.teams].sort((a, b) => b.score - a.score);
  return (
    <div className="live-demo-scores live-demo-scores--8">
      {teams.map((t, i) => (
        <Chip key={t.id} n={i + 1} name={t.name} score={t.score} />
      ))}
    </div>
  );
}

function SoundButton({ ready, onUnlock }: { ready: boolean; onUnlock: () => void }) {
  if (ready) return null;
  return (
    <button className="sound-unlock" onClick={onUnlock}>
      ВКЛЮЧИТЬ ЗВУК
    </button>
  );
}

function DemoWaiting({ state, speaking }: { state: GameState; speaking: boolean }) {
  return (
    <>
      <TopBar
        kicker="ПРЯМОЙ ЭФИР · КОНКУРС 1"
        title="ИСПРАВЛЕННОМУ ВЕРИТЬ"
        subtitle={state.phase === "rules" ? "Орион объявляет правила" : "Ожидание старта"}
        timer="02:00"
        timerLabel="НА ОТВЕТ"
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
          {state.phase === "rules" && (
            <div className="demo-rules">
              <div className="label">ОЦЕНКА КОНКУРСА</div>
              <div className="demo-rules-grid">
                <div><b>3</b><span>3 верных</span></div>
                <div><b>2</b><span>2 верных + 1 неверный</span></div>
                <div><b>−1</b><span>1 верный + 2 неверных</span></div>
                <div><b>−3</b><span>ничего / всё неверно</span></div>
              </div>
            </div>
          )}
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

function DemoAnswering({ state, timer }: { state: GameState; timer: { remaining: number } }) {
  const submitted = state.teams.filter((t) => t.submitted).length;
  return (
    <>
      <TopBar
        kicker="КОНКУРС 1 · ИСПРАВЛЕННОМУ ВЕРИТЬ"
        title="ИДЁТ КОНКУРС"
        subtitle="10 фактов · 3 ошибки · 2 минуты"
        right={<div className="score-ghost">01</div>}
      />
      <div className="demo-run">
        <div className="demo-run-timer">{fmt(timer.remaining)}</div>
        <div className="demo-run-caption">
          {state.phase === "paused" ? (timer.remaining <= 0 ? "ВРЕМЯ ВЫШЛО" : "ПАУЗА") : "КОМАНДЫ РАБОТАЮТ НА НОУТБУКАХ"}
        </div>
        <div className="demo-run-status">
          {state.teams.map((t) => (
            <div key={t.id} className={`demo-status${t.submitted ? " demo-status--done" : ""}`}>
              <span className="n">{String(t.id).padStart(2, "0")}</span>
              <span className="t">{t.name}</span>
              <span className="s">{t.submitted ? "СДАЛ" : "ДУМАЕТ"}</span>
            </div>
          ))}
        </div>
        <div className="demo-run-count">Сдали {submitted} из {state.teams.length}</div>
      </div>
      <ScoreStrip state={state} />
    </>
  );
}

function DemoResults({ state }: { state: GameState }) {
  const rows = state.results || [];
  return (
    <>
      <TopBar
        kicker="КОНКУРС 1 · РЕЗУЛЬТАТЫ"
        title="ТАБЛИЦА"
        subtitle="Баллы за конкурс и итог после первого конкурса"
        right={<div className="score-ghost">01</div>}
      />
      <div className="score-rows">
        {rows.map((r) => (
          <div key={r.teamId} className="score-row">
            <div className="score-rank">{String(r.place).padStart(2, "0")}</div>
            <div className="score-name">{r.name}</div>
            <div className="score-total">
              <b className={r.score < 0 ? "red" : "gold"}>{r.score > 0 ? `+${r.score}` : r.score}</b>
              <span className="label">КОНКУРС</span>
            </div>
            <div className="score-bar">
              <i style={{ width: `${Math.max(0, Math.min(100, ((r.score + 3) / 6) * 100))}%` }} />
            </div>
            <div className="score-total">
              <b>{r.total > 0 ? `+${r.total}` : r.total}</b>
              <span className="label">ИТОГО</span>
            </div>
          </div>
        ))}
      </div>
      <ScoreStrip state={state} />
    </>
  );
}

export function DemoLive() {
  const { state, timer, connected, voiceEnded } = useLive();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [soundReady, setSoundReady] = useState(false);
  const voiceKey = state?.voice?.seq ?? state?.voice?.at ?? 0;

  const unlock = async () => {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        await ctx.resume();
        await ctx.close();
      }
    } catch {}
    setSoundReady(true);
  };

  useEffect(() => {
    if (!soundReady || !state?.voice?.file) {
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
  }, [voiceKey, soundReady]);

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
      {state.contest === 2 ? (
        <DemoContest2 state={state} timer={timer} />
      ) : state.phase === "waiting" || state.phase === "rules" ? (
        <DemoWaiting state={state} speaking={speaking} />
      ) : state.phase === "results" ? (
        <DemoResults state={state} />
      ) : (
        <DemoAnswering state={state} timer={timer} />
      )}
      {state.contest === 1 && <SoundButton ready={soundReady} onUnlock={unlock} />}
    </>
  );
}
