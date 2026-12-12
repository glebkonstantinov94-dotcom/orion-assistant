import { useState } from "react";
import { Btn, Panel, TopBar } from "../components/ui";
import { adminAction, clearToken, fmt, type Answer2, type GameState, type Task2 } from "./api";

const PHASE_LABEL: Record<GameState["phase"], string> = {
  waiting: "ожидание",
  rules: "правила",
  answering: "ответы",
  paused: "пауза",
  jury: "жюри проверяет",
  results: "результаты",
};

const SCORES = [6, 3, 0];

export function AdminContest2({ state, timer }: { state: GameState; timer: { remaining: number } }) {
  const [viewTeamId, setViewTeamId] = useState<number | null>(null);
  const [scoreTeamId, setScoreTeamId] = useState<number | "">("");

  const tasks = state.tasks2 || [];
  const answers = state.answers2 || [];
  const assignments = state.assignments || {};
  const taskOf = (teamId: number): Task2 | undefined => {
    const id = assignments[String(teamId)];
    return tasks.find((t) => t.id === id);
  };
  const answerOf = (teamId: number): Answer2 | undefined => answers.find((a) => a.teamId === teamId);
  const submitted = answers.filter((a) => a.submittedAt).length;

  const viewTeam = state.teams.find((t) => t.id === viewTeamId);
  const viewTask = viewTeamId ? taskOf(viewTeamId) : undefined;
  const viewAnswer = viewTeamId ? answerOf(viewTeamId) : undefined;
  const scoreAnswer = scoreTeamId ? answerOf(Number(scoreTeamId)) : undefined;

  const act = (action: string, payload: Record<string, unknown> = {}) => {
    adminAction(action, payload).catch((e) => alert(e instanceof Error ? e.message : "Ошибка"));
  };

  const statusOf = (teamId: number) => {
    const a = answerOf(teamId);
    if (!a) return state.drafts?.[String(teamId)] ? "черновик" : "ждёт";
    if (a.submittedAt) return a.status === "jury" ? "оценён" : "ответ сдан";
    return "время вышло";
  };

  return (
    <>
      <TopBar
        kicker="ПУЛЬТ · КОНКУРС 2 · ГДЕ ЛОГИКА?"
        title="УПРАВЛЕНИЕ"
        subtitle={`${state.stageTitle} · ${PHASE_LABEL[state.phase]}`}
        timer={state.phase === "results" ? undefined : fmt(timer.remaining)}
        timerLabel="ОСТАЛОСЬ"
        right={
          <div className="live-admin-top-right">
            <span className="label">{submitted} / {state.teams.length} ответов</span>
            <Btn className="btn--sm" onClick={() => { clearToken(); window.location.reload(); }}>Выйти</Btn>
          </div>
        }
      />

      <div className="live-admin">
        <Panel className="live-admin-left">
          <div className="admin-panel-head">
            <div className="label">КОМАНДЫ</div>
            <span className="label">ИТОГ</span>
          </div>
          <div className="admin-team-list">
            {state.teams.map((t) => {
              return (
                <div key={t.id} className="admin-team" onClick={() => setViewTeamId(t.id)} title="Показать ответ">
                  <span className="admin-team-n">{String(t.id).padStart(2, "0")}</span>
                  <div className="admin-team-main">
                    <div className="admin-team-name">{t.name}</div>
                    <div className="admin-team-meta">
                      {t.online ? "на связи" : "нет связи"} · {statusOf(t.id)}
                    </div>
                  </div>
                  <b className="gold">{t.score}</b>
                </div>
              );
            })}
          </div>
          <div className="admin-backup">
            <span className="label">ФАЗА</span>
            <span className="gold">{PHASE_LABEL[state.phase]}</span>
          </div>
          <div className="admin-network">
            <span className="label">КОМАНДЫ</span>
            <b>{state.network?.lanUrl || "—"}</b>
            <span className="label" style={{ marginTop: 4 }}>ДЕМО</span>
            <b>{state.network?.demoUrl || "—"}</b>
            <span className="muted" style={{ marginTop: 4 }}>
              Сеть: {state.network?.ssid || "—"} · {state.network?.iface || "—"}
            </span>
            <a
              className="label"
              href="/connect"
              target="_blank"
              rel="noreferrer"
              style={{ marginTop: 6, color: "var(--gold2)" }}
            >
              ВСЕ ССЫЛКИ И QR →
            </a>
          </div>
          <div className="admin-controls admin-controls--tight">
            <Btn
              className="btn--sm"
              onClick={() => act("shuffle")}
              disabled={state.phase !== "waiting" && state.phase !== "rules"}
            >
              Пережеребьевать
            </Btn>
            <Btn className="btn--sm" onClick={() => act("reset")}>Сброс</Btn>
            <Btn className="btn--sm" onClick={() => act("toggleDemoMode")}>
              {state.demoMode ? "Демо: только сдавшие" : "Демо-режим: выкл"}
            </Btn>
          </div>
        </Panel>

        <div className="live-admin-center">
          <Panel className="live-admin-card">
            <div className="admin-panel-head">
              <div className="label">ХОД КОНКУРСА</div>
              <span className="label">{state.phase === "answering" ? "ИДЁТ" : PHASE_LABEL[state.phase]}</span>
            </div>

            <div className="admin-scenario">
              <span className={state.phase === "waiting" ? "on" : ""}>1. Ожидание</span>
              <span className={state.phase === "rules" ? "on" : ""}>2. Правила</span>
              <span className={state.phase === "answering" || state.phase === "paused" ? "on" : ""}>3. Ответы</span>
              <span className={state.phase === "jury" ? "on" : ""}>4. Жюри</span>
              <span className={state.phase === "results" ? "on" : ""}>5. Итоги</span>
            </div>
            <div className="admin-scenario-note">
              Все 8 команд отвечают одновременно. После отправки ответ не редактируется.
              Балл ставит жюри: 6 — верно, 3 — общий смысл, 0 — неверно.
            </div>

            <div className="admin-controls">
              <Btn onClick={() => act("opening")} disabled={state.phase === "results"}>Ожидание</Btn>
              <Btn onClick={() => act("rules")} disabled={state.phase === "results"}>Правила</Btn>
              <Btn variant="primary" onClick={() => act("start")} disabled={state.phase === "results"}>Старт</Btn>
              <Btn onClick={() => act("pause")}>Пауза</Btn>
              <Btn onClick={() => act("resume")}>Продолжить</Btn>
              <Btn onClick={() => act("finish")} disabled={state.phase === "results"}>
                {state.phase === "jury" ? "Итоги конкурса 2" : "Завершить"}
              </Btn>
            </div>

            <div className="admin-divider" />
            <div className="admin-panel-head">
              <div className="label">ОТВЕТЫ КОМАНД</div>
              <span className="label">КЛЮЧИ — НА ПУЛЬТЕ</span>
            </div>
            <div className="admin-table c2-admin-table">
              <div className="admin-table-head">
                <span>КОМАНДА</span>
                <span>ЗАДАНИЕ</span>
                <span>ОТВЕТ</span>
                <span>ЭТАЛОН</span>
                <span>БАЛЛ</span>
              </div>
              {state.teams.map((t) => {
                const task = taskOf(t.id);
                const a = answerOf(t.id);
                return (
                  <div className="admin-table-row" key={t.id} onClick={() => setViewTeamId(t.id)} title="Показать ответ">
                    <span>{t.name}</span>
                    <span>{task?.title || "—"}</span>
                    <span className="c2-table-text">{a?.text || "—"}</span>
                    <span className="gold c2-table-text">{task?.answer || "—"}</span>
                    <span className={a && a.score > 0 ? "gold" : "red"}>{a ? a.score : "—"}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="live-admin-right">
          <Panel className="live-admin-voice">
            <div className="admin-panel-head">
              <div className="label">ОЦЕНКА КОНКУРСА 2</div>
              <span className="label">6 / 3 / 0</span>
            </div>
            <div className="admin-score-rules">
              <span>6 — ответ полностью верен</span>
              <span>3 — указан только общий смысл</span>
              <span>0 — неверно или нет ответа</span>
            </div>
            <div className="admin-controls admin-controls--tight" style={{ marginTop: 10 }}>
              <select
                className="input live-select"
                value={scoreTeamId}
                onChange={(e) => setScoreTeamId(e.target.value ? Number(e.target.value) : "")}
              >
                <option value="">Жюри: команда…</option>
                {state.teams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              {SCORES.map((s) => (
                <Btn
                  key={s}
                  className="btn--sm"
                  disabled={!scoreTeamId || (s !== 0 && !scoreAnswer?.text)}
                  onClick={() => act("overrideScore2", { teamId: Number(scoreTeamId), score: s })}
                >
                  {s}
                </Btn>
              ))}
            </div>
            <div className="admin-footnote">
              Балл можно поправить до итогов. Ответ команды не теряется.
            </div>
          </Panel>

          <Panel className="live-admin-voice">
            <div className="admin-panel-head">
              <div className="label">ОЗВУЧКА · DMITRY 02</div>
              <span className="label">НЕ ЗАПИСАНА</span>
            </div>
            <div className="live-admin-note">
              Реплики конкурса 2 ещё не записаны: сначала утверждаем текст, потом генерируем.
              Старые 19 реплик конкурса 1 не перегенерируются.
            </div>
            <div className="admin-controls admin-controls--tight">
              <Btn className="btn--sm" onClick={() => act("voiceStop")}>Стоп</Btn>
            </div>
          </Panel>
        </div>
      </div>

      {viewTeamId && viewTeam && viewTask && (
        <div className="admin-modal-backdrop" onClick={() => setViewTeamId(null)}>
          <div className="admin-modal c2-admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <div>
                <div className="label">ОТВЕТ КОМАНДЫ</div>
                <div className="admin-modal-title">{viewTeam.name} · {viewTask.title}</div>
              </div>
              <Btn className="btn--sm" onClick={() => setViewTeamId(null)}>Закрыть</Btn>
            </div>
            <div className="c2-admin-modal-body">
              <div className="c2-admin-modal-images">
                <img src={viewTask.card || viewTask.images[0]} alt="Клиническая сцена" />
              </div>
              <div className="c2-admin-modal-text">
                <div className="label">ОТВЕТ КОМАНДЫ</div>
                <div className="c2-admin-answer">{viewAnswer?.text || "—"}</div>
                <div className="label" style={{ marginTop: 14 }}>ЭТАЛОН</div>
                <div className="gold">{viewTask.answer}</div>
                <div className="c2-rubric" style={{ marginTop: 14 }}>
                  <div><b>6</b> — {viewTask.rubric?.six}</div>
                  <div><b>3</b> — {viewTask.rubric?.three}</div>
                  <div><b>0</b> — {viewTask.rubric?.zero}</div>
                </div>
                {viewTask.note && <div className="muted" style={{ marginTop: 10 }}>{viewTask.note}</div>}
                <div className="admin-controls admin-controls--tight" style={{ marginTop: 16 }}>
                  {SCORES.map((s) => (
                    <Btn
                      key={s}
                      className="btn--sm"
                      disabled={!viewAnswer?.text && s !== 0}
                      onClick={() => act("overrideScore2", { teamId: viewTeam.id, score: s })}
                    >
                      {s}
                    </Btn>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
