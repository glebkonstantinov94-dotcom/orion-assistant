import { useEffect, useState } from "react";
import { Btn, Panel, TopBar } from "../components/ui";
import { submitAnswer, fmt, type GameState } from "./api";
import { useLive } from "./useLive";

function TeamWaiting({ state }: { state: GameState }) {
  const team = state.myTeam;
  return (
    <>
      <TopBar
        kicker="ЭТАП 1 · ОЖИДАНИЕ СТАРТА"
        title="ИСПРАВЛЕННОМУ ВЕРИТЬ"
        subtitle={`Экипаж «${team?.name || "—"}»`}
        timer="00:00"
        timerLabel="СТАРТ ПО КОМАНДЕ"
        total={state.cardsCount}
        current={1}
        danger={false}
      />
      <div className="wait-layout">
        <Panel className="wait-main">
          <div className="label">ТЕКУЩИЙ ЭТАП</div>
          <div className="wait-stage">01</div>
          <div className="wait-title">«Исправленному верить»</div>
          <div className="wait-copy">
            Ждите команды администратора. Как только этап начнётся, дело появится
            на этом экране, а таймер запустится автоматически.
          </div>
          <div className="wait-meta">
            <div>
              <span className="label">ВАШ СЧЁТ</span>
              <b>{team?.score ?? 0}</b>
            </div>
            <div>
              <span className="label">ДЕЛ</span>
              <b>{state.cardsCount}</b>
            </div>
            <div>
              <span className="label">ВРЕМЯ</span>
              <b>45 с</b>
            </div>
          </div>
        </Panel>
        <Panel className="wait-side">
          <div className="label">ПРАВИЛА ЭТАПА</div>
          <ul className="wait-rules">
            <li>Восемь дел, в каждом одна ошибка</li>
            <li>45 секунд на дело</li>
            <li>Точное исправление — 3 балла</li>
            <li>Только место ошибки — 1 балл</li>
            <li>Подсказка — минус 1 балл</li>
          </ul>
          <div className="wait-divider" />
          <div className="label">ПОМОЩНИК</div>
          <div className="wait-assistant">
            <div className="assistant-orb" />
            <div>
              <div className="wait-assistant-title">Орион на связи</div>
              <div className="muted">Повторит правила. Ответы не подсказывает.</div>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}

function TeamCard({ state, timer }: { state: GameState; timer: { remaining: number } }) {
  const card = state.card;
  const [selected, setSelected] = useState("");
  const [text, setText] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSelected("");
    setText("");
    setShowHint(false);
    setError("");
  }, [card.id]);

  const answered = !!state.myAnswer;
  const canAnswer = state.phase === "card" && !answered;
  const revealed = state.phase === "reveal";

  const submit = async () => {
    if (!selected) {
      setError("Выберите вариант или поле с ошибкой");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await submitAnswer(card.id, selected, text);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить ответ");
    } finally {
      setBusy(false);
    }
  };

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
          <img className="live-portrait" src={card.portrait} alt={card.person.name} />
          <div className="portrait-caption">
            <span className="label">{card.person.name.toUpperCase()}</span>
            <span className="label">{card.no} / 08</span>
          </div>
        </Panel>

        <Panel className="case-dossier">
          <div className="label">КАРТОЧКА · НАЙДИТЕ ОШИБКУ</div>
          <h1 className="case-name">{card.person.name.toUpperCase()}</h1>
          <div className="case-sub">{card.role}</div>

          {card.answerMode === "field" ? (
            <div className="live-fields">
              {card.fields.map((f) => (
                <button
                  key={f.label}
                  className={`live-field-btn${selected === f.label ? " live-field-btn--selected" : ""}${
                    revealed && f.error ? " live-field-btn--wrong" : ""
                  }`}
                  onClick={() => canAnswer && setSelected(f.label)}
                  disabled={!canAnswer}
                >
                  <span className="label">{f.label}</span>
                  <span className={`live-field-value${revealed && f.error ? " live-wrong-value" : ""}`}>
                    {f.value}
                  </span>
                  {revealed && f.error && (
                    <span className="live-correct">верно: {f.correct}</span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="live-options">
              {card.options?.map((o) => (
                <button
                  key={o.id}
                  className={`live-option${selected === o.id ? " live-option--selected" : ""}`}
                  onClick={() => canAnswer && setSelected(o.id)}
                  disabled={!canAnswer}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}

          {card.answerMode === "field" && canAnswer && (
            <input
              className="input live-correction"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Напишите правильный вариант…"
            />
          )}

          {canAnswer && (
            <>
              {!selected && (
                <div className="live-select-hint">Сначала нажмите на поле или вариант с ошибкой</div>
              )}
              <div className="live-submit-row">
                <Btn variant="primary" onClick={submit} disabled={busy}>
                  {busy ? "Отправка…" : "Отправить ответ"}
                </Btn>
                <Btn className="btn--sm" onClick={() => setShowHint((v) => !v)}>
                  Подсказка
                </Btn>
              </div>
            </>
          )}

          {showHint && <div className="live-hint">{card.hint1}</div>}
          {error && <div className="live-error">{error}</div>}

          {answered && (
            <div className="live-result">
              <span className="label">ОТВЕТ ПРИНЯТ</span>
              <b>{state.myAnswer?.score} / 3</b>
              <span className="muted">
                {state.myAnswer?.status === "auto"
                  ? "проверено автоматически"
                  : "проверено жюри"}
              </span>
            </div>
          )}

          {revealed && (
            <div className="why">
              <div className="label">ПОЧЕМУ</div>
              <div className="value">{card.reveal}</div>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

function TeamResults({ state }: { state: GameState }) {
  const teams = [...state.teams].sort((a, b) => b.score - a.score);
  const max = Math.max(1, ...teams.map((t) => t.score));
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
          <div key={t.id} className={`score-row${i === teams.length - 1 ? " score-row--elim" : ""}`}>
            <div className="score-rank">{String(i + 1).padStart(2, "0")}</div>
            <div className="score-name">{t.name}</div>
            <div className="score-total">
              <b>{t.score}</b>
              <span className="label">ВСЕГО</span>
            </div>
            <div className="score-bar">
              <i style={{ width: `${(t.score / max) * 100}%` }} />
            </div>
            <div className="score-note">{i === teams.length - 1 ? "ПОКИДАЕТ ЭКСПЕДИЦИЮ" : ""}</div>
          </div>
        ))}
      </div>
    </>
  );
}

export function TeamLive() {
  const { state, timer, connected } = useLive();

  if (!state) return <div className="live-loading">Подключение к серверу…</div>;

  return (
    <>
      <div className={`live-connection${connected ? "" : " live-connection--off"}`}>
        {connected ? "НА СВЯЗИ" : "НЕТ СВЯЗИ"}
      </div>
      {state.phase === "waiting" ? (
        <TeamWaiting state={state} />
      ) : state.phase === "results" ? (
        <TeamResults state={state} />
      ) : (
        <TeamCard state={state} timer={timer} />
      )}
    </>
  );
}
