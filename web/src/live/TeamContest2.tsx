import { useEffect, useState } from "react";
import { Btn, Panel, TopBar } from "../components/ui";
import { fmt, saveDraft, submitText, type GameState } from "./api";

function Waiting({ state }: { state: GameState }) {
  const team = state.myTeam;
  const rules = state.phase === "rules";
  return (
    <>
      <TopBar
        kicker="КОНКУРС 2 · ОЖИДАНИЕ"
        title="ГДЕ ЛОГИКА?"
        subtitle={`Экипаж «${team?.name || "—"}»`}
        timer="00:00"
        timerLabel={rules ? "СЛУШАЙТЕ ПРАВИЛА" : "ЖДЁМ СТАРТ"}
        danger={false}
      />
      <div className="wait-layout">
        <Panel className="wait-main">
          <div className="label">КОНКУРС</div>
          <div className="wait-stage">02</div>
          <div className="wait-title">«Где логика?»</div>
          <div className="wait-copy">
            {rules
              ? "Орион объявляет правила. Старт — по команде оператора. Не закрывайте страницу."
              : "Ждите команды администратора. Как только конкурс начнётся, на этом экране появятся 2–3 изображения и окно ответа."}
          </div>
          <div className="wait-meta">
            <div>
              <span className="label">ВАШ ИТОГ</span>
              <b>{team?.score ?? 0}</b>
            </div>
            <div>
              <span className="label">КАРТИНОК</span>
              <b>{state.rules.imagesMin ?? 2}–{state.rules.imagesMax ?? 3}</b>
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
            <li>На экране 2–3 изображения</li>
            <li>Сопоставьте их и назовите состояние</li>
            <li>Ответ вводится вручную</li>
            <li>2 минуты на ответ</li>
            <li>Отправка — один раз, изменить нельзя</li>
            <li>6 — верно, 3 — общий смысл, 0 — неверно</li>
          </ul>
          <div className="wait-copy" style={{ marginTop: 12 }}>
            Смотрите на цифры и детали сцены. Диагноз на изображениях не написан.
          </div>
        </Panel>
      </div>
    </>
  );
}

function Task({ state, timer }: { state: GameState; timer: { remaining: number } }) {
  const task = state.myTask2;
  const submitted = Boolean(state.myAnswer2?.submittedAt);
  const [text, setText] = useState(state.myAnswer2?.text ?? state.myDraft ?? "");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const answerMax = state.rules.answerMax ?? 300;
  const timeUp = timer.remaining <= 0 || state.phase === "jury";
  const paused = state.phase === "paused" && !timeUp;
  const locked = submitted || timeUp || paused;

  useEffect(() => {
    if (locked || !text.trim()) return;
    const t = setTimeout(() => {
      saveDraft(text).catch(() => {});
    }, 900);
    return () => clearTimeout(t);
  }, [text, locked]);

  if (!task) {
    return <div className="live-loading">Задание ещё не выдано. Ждите команды оператора.</div>;
  }

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      await submitText(task.id, text);
      setConfirm(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить ответ");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TopBar
        kicker="КОНКУРС 2 · ГДЕ ЛОГИКА?"
        title="СОПОСТАВЬТЕ И НАЗОВИТЕ"
        subtitle="2–3 изображения · один ответ"
        timer={fmt(timer.remaining)}
        timerLabel={submitted ? "ОТВЕТ ПРИНЯТ" : timeUp ? "ВРЕМЯ ВЫШЛО" : paused ? "ПАУЗА" : "ДО КОНЦА"}
      />
      <div className="c2-layout">
        <Panel className={`c2-exhibits c2-exhibits--${task.layout || "pair"}`}>
          {task.images.map((src, i) => (
            <figure className="c2-exhibit" key={src}>
              <img src={src} alt={`Изображение ${i + 1}`} />
              <figcaption className="label">{String(i + 1).padStart(2, "0")}</figcaption>
            </figure>
          ))}
        </Panel>

        <Panel className="c2-answer">
          <div className="label">ВАШ ОТВЕТ</div>
          <div className="c2-prompt">{task.prompt}</div>
          {submitted ? (
            <div className="c2-accepted">
              <span className="label">ОТВЕТ ПРИНЯТ</span>
              <b>{state.myAnswer2?.text}</b>
              <span className="muted">Ждите результаты конкурса.</span>
            </div>
          ) : (
            <>
              <textarea
                className="c2-input"
                value={text}
                maxLength={answerMax}
                disabled={locked}
                placeholder="Назовите синдром, болезнь или патологическое состояние…"
                onChange={(e) => {
                  setError("");
                  setText(e.target.value);
                }}
              />
              <div className="c2-counter">
                {text.length} / {answerMax}
              </div>
              {error && <div className="live-error">{error}</div>}
              {confirm ? (
                <div className="c2-confirm">
                  <span>После отправки изменить ответ нельзя.</span>
                  <div className="admin-controls admin-controls--tight">
                    <Btn variant="primary" onClick={send} disabled={busy}>
                      {busy ? "Отправка…" : "Да, отправить"}
                    </Btn>
                    <Btn onClick={() => setConfirm(false)} disabled={busy}>Отмена</Btn>
                  </div>
                </div>
              ) : (
                <div className="c2-submit">
                  <Btn
                    variant="primary"
                    onClick={() => setConfirm(true)}
                    disabled={busy || text.trim().length < 2 || locked}
                  >
                    Отправить
                  </Btn>
                  {text.trim().length >= 2 && !locked && (
                    <span className="muted">Черновик сохраняется автоматически</span>
                  )}
                </div>
              )}
              {!submitted && timeUp && (
                <div className="live-hint">Время вышло. Черновик сохранён; ответ уйдёт жюри.</div>
              )}
              {!submitted && paused && (
                <div className="live-hint">Пауза. Ответы временно недоступны — ждите команды оператора.</div>
              )}
            </>
          )}
        </Panel>
      </div>
    </>
  );
}

function Results({ state }: { state: GameState }) {
  const result = state.myResult2;
  const task = result?.task || state.myTask2;
  if (!result || !task) {
    return <div className="live-loading">Результаты ещё не готовы. Ждите команды оператора.</div>;
  }
  const score = result.score;
  return (
    <>
      <TopBar
        kicker="КОНКУРС 2 · РЕЗУЛЬТАТ"
        title="ГДЕ ЛОГИКА?"
        subtitle={`Экипаж «${state.myTeam?.name || "—"}»`}
        right={<div className="score-ghost">02</div>}
      />
      <div className="case-grid">
        <Panel className="c2-result-images">
          {task.images.map((src, i) => (
            <img key={src} src={src} alt={`Изображение ${i + 1}`} />
          ))}
        </Panel>
        <Panel className="case-dossier">
          <div className="label">ВАШ РЕЗУЛЬТАТ</div>
          <div className="team-result-score">
            <b>{score > 0 ? `+${score}` : score}</b>
            <span className="label">БАЛЛОВ ЗА КОНКУРС</span>
            <span className="muted">
              место {result.place} из {state.teams.length} · итог {result.total}
            </span>
          </div>
          <div className="c2-result-answer">
            <div>
              <div className="label">ВАШ ОТВЕТ</div>
              <div className="value">{result.text || "—"}</div>
            </div>
            <div>
              <div className="label">ВЕРНЫЙ ОТВЕТ</div>
              <div className="value gold">{task.answer}</div>
            </div>
          </div>
          <div className="why">
            <div className="label">КРИТЕРИИ</div>
            <div className="c2-rubric">
              <div><b>6</b> — {task.rubric?.six}</div>
              <div><b>3</b> — {task.rubric?.three}</div>
              <div><b>0</b> — {task.rubric?.zero}</div>
            </div>
            {task.note && <div className="muted" style={{ marginTop: 10 }}>{task.note}</div>}
          </div>
        </Panel>
      </div>
    </>
  );
}

export function TeamContest2({ state, timer }: { state: GameState; timer: { remaining: number } }) {
  if (state.phase === "waiting" || state.phase === "rules") return <Waiting state={state} />;
  if (state.phase === "results") return <Results state={state} />;
  return <Task state={state} timer={timer} />;
}
