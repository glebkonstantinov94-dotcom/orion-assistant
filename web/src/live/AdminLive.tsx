import { useState } from "react";
import { Btn, Panel, TopBar } from "../components/ui";
import { adminAction, clearToken, fmt, type GameState, type Task } from "./api";
import { AdminContest2 } from "./AdminContest2";
import { useLive } from "./useLive";

const PHASE_LABEL: Record<GameState["phase"], string> = {
  waiting: "ожидание",
  rules: "правила",
  answering: "ответы",
  paused: "пауза",
  jury: "жюри",
  results: "результаты",
};

const SCORE_OPTIONS = [-3, -1, 0, 1, 2, 3];

export function AdminLive() {
  const { state, timer } = useLive();
  const [cueId, setCueId] = useState("");
  const [scoreTeamId, setScoreTeamId] = useState<number | "">("");
  const [viewTeamId, setViewTeamId] = useState<number | null>(null);

  if (!state) return <div className="live-loading">Подключение к серверу…</div>;

  if (state.contest === 2) return <AdminContest2 state={state} timer={timer} />;

  const tasks = state.tasks || [];
  const assignments = state.assignments || {};
  const answers = state.answers || [];
  const taskOf = (teamId: number): Task | undefined => {
    const id = assignments[String(teamId)];
    return tasks.find((t) => t.id === id);
  };
  const answerOf = (teamId: number) => answers.find((a) => a.teamId === teamId);
  const submittedCount = answers.filter((a) => a.submittedAt).length;
  const viewTeam = state.teams.find((t) => t.id === viewTeamId);
  const viewTask = viewTeamId ? taskOf(viewTeamId) : undefined;
  const viewAnswer = viewTeamId ? answerOf(viewTeamId) : undefined;
  const viewTextErrors = viewTask
    ? (viewTask.errors || []).filter((n) => n !== viewTask.visualError)
    : [];

  const cues = state.voiceCatalog
    ? Array.from(
        new Set([
          ...state.voiceCatalog.opening,
          ...state.voiceCatalog.rules,
          ...state.voiceCatalog.start,
          ...Object.values(state.voiceCatalog.timer),
          ...state.voiceCatalog.results,
          ...state.voiceCatalog.transition,
        ]),
      )
    : [];

  const act = (action: string, payload: Record<string, unknown> = {}) => {
    adminAction(action, payload).catch((e) => alert(e instanceof Error ? e.message : "Ошибка"));
  };

  const logout = () => {
    clearToken();
    window.location.reload();
  };

  return (
    <>
      <TopBar
        kicker="ПУЛЬТ · КОНКУРС 1 · ИСПРАВЛЕННОМУ ВЕРИТЬ"
        title="УПРАВЛЕНИЕ"
        subtitle={`${state.stageTitle} · ${PHASE_LABEL[state.phase]}`}
        timer={state.phase === "results" ? "—" : fmt(timer.remaining)}
        timerLabel="ОСТАЛОСЬ"
        right={
          <div className="live-admin-top-right">
            <span className="label">{submittedCount} / {state.teams.length} ответов</span>
            <Btn className="btn--sm" onClick={logout}>Выйти</Btn>
          </div>
        }
      />

      <div className="live-admin">
        <Panel className="live-admin-left">
          <div className="admin-panel-head">
            <div className="label">КОМАНДЫ</div>
            <span className="label">БАЛЛ</span>
          </div>
          <div className="admin-team-list">
            {state.teams.map((t) => {
              const a = answerOf(t.id);
              return (
                <div key={t.id} className="admin-team" onClick={() => setViewTeamId(t.id)} title="Показать задание">
                  <span className="admin-team-n">{String(t.id).padStart(2, "0")}</span>
                  <div className="admin-team-main">
                    <div className="admin-team-name">{t.name}</div>
                    <div className="admin-team-meta">
                      {t.online ? "на связи" : "нет связи"} · {a ? (a.submittedAt ? "ответ сдан" : "не сдал") : "ждёт"}
                    </div>
                  </div>
                  <b className="gold">{a ? a.score : "—"}</b>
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
            <Btn
              className="btn--sm"
              onClick={() => act("toggleDemoMode")}
            >
              {state.demoMode ? "Демо: только сдавшие" : "Демо-режим: выкл"}
            </Btn>
          </div>
        </Panel>

        <div className="live-admin-center">
          <Panel className="live-admin-card">
            <div className="admin-panel-head">
              <div className="label">ХОД КОНКУРСА</div>
              <span className="label">
                {state.phase === "answering" ? "ИДЁТ" : PHASE_LABEL[state.phase]}
              </span>
            </div>

            <div className="admin-scenario">
              <span className={state.phase === "waiting" ? "on" : ""}>1. Открытие</span>
              <span className={state.phase === "rules" ? "on" : ""}>2. Правила</span>
              <span className={state.phase === "answering" || state.phase === "paused" ? "on" : ""}>3. Старт</span>
              <span className={state.phase === "results" ? "on" : ""}>4. Итоги</span>
              <span className={state.phase === "results" ? "on" : ""}>5. Конкурс 2 · «Где логика?»</span>
            </div>
            <div className="admin-scenario-note">
              Конкурс 1 — один этап: все 8 команд отвечают одновременно, переключения карточек нет.
              Нажми на команду в списке или в таблице, чтобы увидеть её задание, выбранные факты и ошибки.
            </div>

            <div className="admin-controls">
              <Btn onClick={() => act("opening")} disabled={state.phase === "results"}>Открытие</Btn>
              <Btn onClick={() => act("rules")} disabled={state.phase === "results"}>Правила</Btn>
              <Btn variant="primary" onClick={() => act("start")} disabled={state.phase === "results"}>Старт</Btn>
              <Btn onClick={() => act("pause")}>Пауза</Btn>
              <Btn onClick={() => act("resume")}>Продолжить</Btn>
              <Btn onClick={() => act("finish")}>Итоги конкурса 1</Btn>
              {state.phase === "results" && (
                <Btn variant="primary" onClick={() => act("nextContest")}>Следующий конкурс →</Btn>
              )}
            </div>
            <div className="admin-controls admin-controls--tight">
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_time_60" })}>1:00</Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_time_30" })}>0:30</Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_time_10" })}>0:10</Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_timeup" })}>Время</Btn>
              <Btn className="btn--sm" onClick={() => act("voiceStop")}>Стоп</Btn>
              <Btn className="btn--sm" onClick={() => act("toggleAutoVoice")}>
                {state.autoVoice ? "Авто вкл" : "Авто выкл"}
              </Btn>
            </div>

            <div className="admin-divider" />
            <div className="admin-panel-head">
              <div className="label">ЗАДАНИЯ</div>
              <span className="label">КЛЮЧИ — НА ПУЛЬТЕ</span>
            </div>
            <div className="admin-view-row">
              <span className="label">ПРОСМОТР ЗАДАНИЯ</span>
              <select
                className="input live-select"
                value={viewTeamId ?? ""}
                onChange={(e) => setViewTeamId(e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">Выбрать команду…</option>
                {state.teams.map((t) => {
                  const task = taskOf(t.id);
                  return (
                    <option key={t.id} value={t.id}>
                      {t.name} — {task?.person.name || "—"}{task?.visualError ? " · ВИЗ." : ""}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="admin-table">
              <div className="admin-table-head">
                <span>КОМАНДА</span>
                <span>ПОРТРЕТ</span>
                <span>ОТВЕТЫ</span>
                <span>ВЕРНО</span>
                <span>БАЛЛ</span>
              </div>
              {state.teams.map((t) => {
                const task = taskOf(t.id);
                const a = answerOf(t.id);
                return (
                  <div className="admin-table-row" key={t.id} onClick={() => setViewTeamId(t.id)} title="Показать задание">
                    <span>{t.name}</span>
                    <span>
                      {task?.person.name || "—"}
                      {task?.visualError && <span className="admin-badge admin-badge--visual">ВИЗ.</span>}
                    </span>
                    <span>
                      {a?.selections.length
                        ? a.selections.map((n) => String(n).padStart(2, "0")).join(" · ")
                        : "—"}
                    </span>
                    <span className="gold">
                      {task?.errors?.map((n) => String(n).padStart(2, "0")).join(" · ") || "—"}
                    </span>
                    <span className={a && a.score < 0 ? "red" : "gold"}>{a ? a.score : "—"}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>

        <div className="live-admin-right">
          <Panel className="live-admin-voice">
            <div className="admin-panel-head">
              <div className="label">ОЗВУЧКА · DMITRY 02</div>
              <span className="label">{state.autoVoice ? "АВТО" : "РУЧНО"}</span>
            </div>
            <div className="live-admin-note">
              Голос: Edge TTS Dmitry, вариант 02, без меток, pitch −8 Гц,
              105 слов/мин. Реплики конкурса 1 — в приложении.
            </div>
            <div className="admin-controls admin-controls--tight">
              <Btn className="btn--sm" onClick={() => act("opening")} disabled={state.phase === "results"}>Открытие</Btn>
              <Btn className="btn--sm" onClick={() => act("rules")} disabled={state.phase === "results"}>Правила</Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_start" })}>Старт</Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_time_60" })}>1:00</Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_time_30" })}>0:30</Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_time_10" })}>0:10</Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_timeup" })}>Время</Btn>
              <Btn
                className="btn--sm"
                onClick={() => act("cue", { id: "c1_results_01", queue: ["c1_results_02", "c1_results_03"] })}
              >
                Результаты
              </Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "c1_transition" })}>Переход</Btn>
              <Btn className="btn--sm" onClick={() => act("voiceStop")}>Стоп</Btn>
            </div>
            <div className="admin-controls admin-controls--tight">
              <select
                className="input live-select"
                value={cueId}
                onChange={(e) => setCueId(e.target.value)}
              >
                <option value="">Выбрать фразу…</option>
                {cues.map((id) => (
                  <option key={id} value={id}>{id}</option>
                ))}
              </select>
              <Btn
                className="btn--sm"
                disabled={!cueId}
                onClick={() => {
                  act("cue", { id: cueId });
                  setCueId("");
                }}
              >
                Играть
              </Btn>
            </div>
          </Panel>

          <Panel className="live-admin-voice">
            <div className="admin-panel-head">
              <div className="label">ОЦЕНКА КОНКУРСА 1</div>
              <span className="label">ПО РЕГЛАМЕНТУ</span>
            </div>
            <div className="admin-score-rules">
              <span>3 верных — 3</span>
              <span>2 верных + 1 неверный — 2</span>
              <span>1 верный + 2 неверных — −1</span>
              <span>ничего / всё неверно — −3</span>
              <span>неполный выбор: +1 / −1 / 0</span>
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
              {SCORE_OPTIONS.map((s) => (
                <Btn
                  key={s}
                  className="btn--sm"
                  disabled={!scoreTeamId}
                  onClick={() => act("overrideScore", { teamId: Number(scoreTeamId), score: s })}
                >
                  {s}
                </Btn>
              ))}
            </div>
            <div className="admin-footnote">
              Ручная оценка — только для спорного случая. Обычно всё считается автоматически.
            </div>
          </Panel>
        </div>
      </div>

      {viewTeamId && viewTeam && viewTask && (
        <div className="admin-modal-backdrop" onClick={() => setViewTeamId(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <div>
                <div className="label">ЗАДАНИЕ КОМАНДЫ</div>
                <div className="admin-modal-title">
                  {viewTeam.name} · {viewTask.person.name}
                </div>
              </div>
              <Btn className="btn--sm" onClick={() => setViewTeamId(null)}>Закрыть</Btn>
            </div>
            <div className="admin-modal-summary">
              {viewTask.visualError ? (
                <>
                  <b>1 визуальная</b> (№{String(viewTask.visualError).padStart(2, "0")} — {viewTask.visualLabel})
                  {" + "}
                  <b>2 текстовые</b> (№{viewTextErrors.map((n) => String(n).padStart(2, "0")).join(" · ")})
                </>
              ) : (
                <><b>3 текстовые</b> (№{(viewTask.errors || []).map((n) => String(n).padStart(2, "0")).join(" · ")})</>
              )}
            </div>
            <div className="admin-modal-body">
              <div className="admin-modal-portrait">
                <img src={viewTask.portrait} alt={viewTask.person.name} />
                <div className="label">ПОРТРЕТ КОМАНДЫ</div>
                {viewTask.portraitOriginal && (
                  <>
                    <img className="admin-modal-original" src={viewTask.portraitOriginal} alt="Оригинал" />
                    <div className="label">ОРИГИНАЛ</div>
                  </>
                )}
              </div>
              <div className="admin-modal-facts">
                {viewTask.facts.map((f) => {
                  const isError = viewTask.errors?.includes(f.no);
                  const isSelected = viewAnswer?.selections.includes(f.no);
                  return (
                    <div
                      key={f.no}
                      className={`admin-modal-fact${isError ? " admin-modal-fact--error" : ""}${isSelected ? " admin-modal-fact--selected" : ""}`}
                    >
                      <span className="no">{String(f.no).padStart(2, "0")}</span>
                      <span className="text">{f.text}</span>
                      <span className="badges">
                        {isError && (
                          f.no === viewTask.visualError
                            ? <span className="admin-badge admin-badge--visual">визуальная</span>
                            : <span className="admin-badge admin-badge--error">ошибка</span>
                        )}
                        {isSelected && <span className="admin-badge admin-badge--selected">выбрано</span>}
                      </span>
                    </div>
                  );
                })}
                <div className="admin-modal-reveal">
                  <div className="label">РАЗБОР</div>
                  <div>{viewTask.reveal}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
