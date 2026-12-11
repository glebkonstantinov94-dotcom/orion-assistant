import { Chip, TopBar } from "../components/ui";
import { fmt, type GameState } from "./api";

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

function Waiting({ state }: { state: GameState }) {
  return (
    <>
      <TopBar
        kicker="ПРЯМОЙ ЭФИР · КОНКУРС 2"
        title="ГДЕ ЛОГИКА?"
        subtitle={state.phase === "rules" ? "Орион объявляет правила" : "Ожидание старта"}
        timer="02:00"
        timerLabel="НА ОТВЕТ"
        danger={false}
      />
      <div className="live-demo-intro">
        <div className="live-demo-intro-text">
          <div className="title title--hero">
            ГДЕ
            <br />
            ЛОГИКА?
          </div>
          <div className="opening-sub">2–3 ИЗОБРАЖЕНИЯ · ОДИН ОТВЕТ</div>
          <div className="live-demo-chips">
            {state.teams.map((t) => (
              <Chip key={t.id} n={t.id} name={t.name} score={t.score} />
            ))}
          </div>
          {state.phase === "rules" && (
            <div className="demo-rules">
              <div className="label">ОЦЕНКА КОНКУРСА</div>
              <div className="demo-rules-grid">
                <div><b>6</b><span>ответ верен</span></div>
                <div><b>3</b><span>общий смысл</span></div>
                <div><b>0</b><span>неверно / нет ответа</span></div>
              </div>
            </div>
          )}
        </div>
        <div className="live-demo-holo c2-demo-holo">
          <div className="c2-demo-figures">
            <div className="c2-demo-figure" />
            <div className="c2-demo-figure" />
            <div className="c2-demo-figure" />
          </div>
          <div className="live-demo-holo-label">ОРИОН НА СВЯЗИ</div>
        </div>
      </div>
      <ScoreStrip state={state} />
    </>
  );
}

function Running({ state, timer }: { state: GameState; timer: { remaining: number } }) {
  const submitted = state.teams.filter((t) => t.submitted).length;
  const jury = state.phase === "jury";
  return (
    <>
      <TopBar
        kicker="КОНКУРС 2 · ГДЕ ЛОГИКА?"
        title={jury ? "ЖЮРИ ПРОВЕРЯЕТ" : "ИДЁТ КОНКУРС"}
        subtitle="2–3 изображения · 2 минуты · 6 / 3 / 0"
        right={<div className="score-ghost">02</div>}
      />
      <div className="demo-run">
        <div className="demo-run-timer">{fmt(timer.remaining)}</div>
        <div className="demo-run-caption">
          {jury ? "ОТВЕТЫ ПРИНЯТЫ" : state.phase === "paused" ? "ПАУЗА" : "КОМАНДЫ РАБОТАЮТ НА НОУТБУКАХ"}
        </div>
        <div className="demo-run-status">
          {state.teams.map((t) => (
            <div key={t.id} className={`demo-status${t.submitted ? " demo-status--done" : ""}`}>
              <span className="n">{String(t.id).padStart(2, "0")}</span>
              <span className="t">{t.name}</span>
              <span className="s">{t.submitted ? "СДАЛ" : jury ? "НЕТ" : "ДУМАЕТ"}</span>
            </div>
          ))}
        </div>
        <div className="demo-run-count">Сдали {submitted} из {state.teams.length}</div>
      </div>
      <ScoreStrip state={state} />
    </>
  );
}

function Results({ state }: { state: GameState }) {
  const rows = state.results || [];
  return (
    <>
      <TopBar
        kicker="КОНКУРС 2 · РЕЗУЛЬТАТЫ"
        title="ТАБЛИЦА"
        subtitle="Баллы за конкурс и сумма после двух конкурсов"
        right={<div className="score-ghost">02</div>}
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
              <i style={{ width: `${Math.max(0, Math.min(100, (r.score / 6) * 100))}%` }} />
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

export function DemoContest2({ state, timer }: { state: GameState; timer: { remaining: number } }) {
  if (state.phase === "waiting" || state.phase === "rules") return <Waiting state={state} />;
  if (state.phase === "results") return <Results state={state} />;
  return <Running state={state} timer={timer} />;
}
