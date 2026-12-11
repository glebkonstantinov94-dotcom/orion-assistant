import { useEffect, useState } from "react";
import { Btn, Panel, TopBar } from "../components/ui";
import { submitAnswer, fmt, type GameState } from "./api";
import { TeamContest2 } from "./TeamContest2";
import { useLive } from "./useLive";

function TeamWaiting({ state }: { state: GameState }) {
  const team = state.myTeam;
  const rulesPhase = state.phase === "rules";
  return (
    <>
      <TopBar
        kicker="КОНКУРС 1 · ОЖИДАНИЕ"
        title="ИСПРАВЛЕННОМУ ВЕРИТЬ"
        subtitle={`Экипаж «${team?.name || "—"}»`}
        timer="00:00"
        timerLabel={rulesPhase ? "СЛУШАЙТЕ ПРАВИЛА" : "ЖДЁМ СТАРТ"}
        danger={false}
      />
      <div className="wait-layout">
        <Panel className="wait-main">
          <div className="label">КОНКУРС</div>
          <div className="wait-stage">01</div>
          <div className="wait-title">«Исправленному верить»</div>
          <div className="wait-copy">
            {rulesPhase
              ? "Орион объявляет правила. Старт — по команде оператора. Не закрывайте страницу."
              : "Ждите команды администратора. Как только конкурс начнётся, на этом экране появится ваш портрет и 10 фактов."}
          </div>
          <div className="wait-meta">
            <div>
              <span className="label">ВАШ СЧЁТ</span>
              <b>{team?.score ?? 0}</b>
            </div>
            <div>
              <span className="label">ФАКТОВ</span>
              <b>{state.rules.facts}</b>
            </div>
            <div>
              <span className="label">ВРЕМЯ</span>
              <b>{fmt(state.rules.answerSec)}</b>
            </div>
          </div>
        </Panel>
        <Panel className="wait-side">
          <div className="label">ПРАВИЛА КОНКУРСА</div>
          <ul className="wait-rules">
            <li>У каждой команды свой портрет</li>
            <li>10 фактов, в трёх — ошибки</li>
            <li>Отметьте ровно 3 ошибочных факта</li>
            <li>2 минуты на ответ</li>
            <li>Можно завершить досрочно</li>
            <li>3 верных — 3 балла; 2 — 2; 1 — −1</li>
            <li>Ничего не выбрано — −3</li>
          </ul>
          <div className="wait-copy" style={{ marginTop: 12 }}>
            Смотрите на портрет и читайте факты. Ошибка может быть в тексте или в самом
            изображении — например, в звёздах на погонах, очках или нагрудных знаках.
          </div>
          <div className="wait-divider" />
          <div className="label">ОРИОН</div>
          <div className="wait-assistant">
            <div className="assistant-orb" />
            <div>
              <div className="wait-assistant-title">Голос ведущего</div>
              <div className="muted">Объявляет правила и следит за временем.</div>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}

function FactRow({
  no,
  text,
  selected,
  disabled,
  onClick,
}: {
  no: number;
  text: string;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`fact-row${selected ? " fact-row--selected" : ""}`}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="fact-no">{String(no).padStart(2, "0")}</span>
      <span className="fact-text">{text}</span>
      <span className={`fact-check${selected ? " fact-check--on" : ""}`} aria-hidden>
        {selected ? "✓" : ""}
      </span>
    </button>
  );
}

function TeamTask({ state, timer }: { state: GameState; timer: { remaining: number } }) {
  const task = state.myTask;
  const [selected, setSelected] = useState<number[]>(state.myAnswer?.selections || []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSelected(state.myAnswer?.selections || []);
    setError("");
  }, [task?.id, state.myAnswer?.submittedAt]);

  if (!task) {
    return (
      <div className="live-loading">
        Задание ещё не выдано. Ждите команды оператора.
      </div>
    );
  }

  const submitted = Boolean(state.myAnswer);
  const timeUp = timer.remaining <= 0;
  const paused = state.phase === "paused" && !timeUp;
  const locked = submitted || timeUp || paused;
  const toggle = (n: number) => {
    if (locked) return;
    setError("");
    setSelected((prev) => {
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      if (prev.length >= state.rules.choose) return prev;
      return [...prev, n];
    });
  };
  const submit = async () => {
    if (selected.length === 0) {
      setError("Выберите хотя бы один факт. Если не выбрать ничего — минус три.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await submitAnswer(task.id, selected);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить ответ");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TopBar
        kicker="КОНКУРС 1 · ИСПРАВЛЕННОМУ ВЕРИТЬ"
        title="НАЙДИТЕ ТРИ ОШИБКИ"
        subtitle={`${task.person.first}${task.person.years ? ` · ${task.person.years}` : ""}`}
        timer={fmt(timer.remaining)}
        timerLabel={submitted ? "ОТВЕТ ПРИНЯТ" : timeUp ? "ВРЕМЯ ВЫШЛО" : paused ? "ПАУЗА" : "ДО КОНЦА"}
      />
      <div className="case-grid">
        <Panel className="portrait-panel">
          <img className="live-portrait" src={task.portrait} alt={task.person.name} />
          <div className="portrait-caption">
            <span className="label">{task.person.name.toUpperCase()}</span>
            <span className="label">ПОРТРЕТ</span>
          </div>
        </Panel>

        <Panel className="case-dossier">
          <div className="label">10 ФАКТОВ · ВЫБЕРИТЕ {state.rules.choose} С ОШИБКОЙ</div>
          <h1 className="case-name case-name--facts">{task.person.name.toUpperCase()}</h1>
          <div className="case-sub">{task.role}</div>

          <div className="fact-list">
            {task.facts.map((f) => (
              <FactRow
                key={f.no}
                no={f.no}
                text={f.text}
                selected={selected.includes(f.no)}
                disabled={locked}
                onClick={() => toggle(f.no)}
              />
            ))}
          </div>

          {!submitted && (
            <div className="fact-footer">
              <div className={`fact-count${selected.length === state.rules.choose ? " fact-count--full" : ""}`}>
                Выбрано {selected.length} из {state.rules.choose}
              </div>
              {!timeUp && !paused && (
                <Btn variant="primary" onClick={submit} disabled={busy || selected.length === 0}>
                  {busy ? "Отправка…" : "Завершить"}
                </Btn>
              )}
            </div>
          )}

          {error && <div className="live-error">{error}</div>}

          {submitted && (
            <div className="live-result">
              <span className="label">ОТВЕТ ПРИНЯТ</span>
              <b>{state.myAnswer?.selections.map((n) => String(n).padStart(2, "0")).join(" · ")}</b>
              <span className="muted">Ждите результаты конкурса.</span>
            </div>
          )}
          {!submitted && timeUp && (
            <div className="live-error">Время вышло. Ответ не отправлен — за конкурс будет −3.</div>
          )}
          {!submitted && paused && (
            <div className="live-hint">Пауза. Ответы временно недоступны — ждите команды оператора.</div>
          )}
        </Panel>
      </div>
    </>
  );
}

function TeamResults({ state }: { state: GameState }) {
  const result = state.myResult;
  const task = result?.task || state.myTask;
  if (!result || !task) {
    return (
      <div className="live-loading">
        Результаты ещё не готовы. Ждите команды оператора.
      </div>
    );
  }
  const portrait = task.portraitOriginal || task.portrait;
  const selections = result.selections || [];
  return (
    <>
      <TopBar
        kicker="КОНКУРС 1 · РЕЗУЛЬТАТ"
        title="ИСПРАВЛЕННОМУ ВЕРИТЬ"
        subtitle={`Экипаж «${state.myTeam?.name || "—"}»`}
        right={<div className="score-ghost">01</div>}
      />
      <div className="case-grid">
        <Panel className="portrait-panel">
          <img className="live-portrait" src={portrait} alt={task.person.name} />
          <div className="portrait-caption">
            <span className="label">{task.person.name.toUpperCase()}</span>
            <span className="label">{task.portraitOriginal ? "ОРИГИНАЛ" : "ПОРТРЕТ"}</span>
          </div>
        </Panel>
        <Panel className="case-dossier">
          <div className="label">ВАШ РЕЗУЛЬТАТ</div>
          <div className="team-result-score">
            <b>{result.score > 0 ? `+${result.score}` : result.score}</b>
            <span className="label">БАЛЛОВ ЗА КОНКУРС</span>
            <span className="muted">место {result.place} из {state.teams.length}</span>
          </div>
          <div className="team-result-grid">
            <div>
              <div className="label">ВАШИ ОТВЕТЫ</div>
              <div className="value">
                {selections.length
                  ? selections.map((n) => String(n).padStart(2, "0")).join(" · ")
                  : "—"}
              </div>
            </div>
            <div>
              <div className="label">ВЕРНЫЕ ОТВЕТЫ</div>
              <div className="value gold">
                {result.errors?.map((n) => String(n).padStart(2, "0")).join(" · ")}
              </div>
            </div>
          </div>
          <div className="why">
            <div className="label">РАЗБОР</div>
            <div className="value">{task.reveal}</div>
          </div>
        </Panel>
      </div>
    </>
  );
}

export function TeamLive() {
  const { state, timer, connected } = useLive();

  if (!state) return <div className="live-loading">Подключение к серверу…</div>;

  if (state.contest === 2) return <TeamContest2 state={state} timer={timer} />;

  return (
    <>
      <div className={`live-connection${connected ? "" : " live-connection--off"}`}>
        {connected ? "НА СВЯЗИ" : "НЕТ СВЯЗИ"}
      </div>
      {state.phase === "waiting" || state.phase === "rules" ? (
        <TeamWaiting state={state} />
      ) : state.phase === "results" ? (
        <TeamResults state={state} />
      ) : (
        <TeamTask state={state} timer={timer} />
      )}
    </>
  );
}
