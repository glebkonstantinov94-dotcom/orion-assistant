import { Btn, Panel, TopBar } from "../components/ui";
import { adminAction, clearToken, fmt, type GameState } from "./api";
import { useLive } from "./useLive";

type Answer = {
  mode?: string;
  options?: { id: string; label: string; correct?: boolean }[];
  fieldLabel?: string;
  correctText?: string;
};

export function AdminLive() {
  const { state, timer, connected } = useLive();

  if (!state) return <div className="live-loading">Подключение к серверу…</div>;

  const card = state.card;
  const answers = state.answers || [];
  const answer = card.answer as Answer | undefined;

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
        kicker={`ПУЛЬТ · ЭТАП 1 · ДЕЛО ${card.no} / 08`}
        title="УПРАВЛЕНИЕ"
        subtitle={`${state.stageTitle} · ${state.phase}`}
        timer={fmt(timer.remaining)}
        timerLabel="ОСТАЛОСЬ"
        right={
          <div className="live-admin-top-right">
            <Btn className="btn--sm" onClick={logout}>
              Выйти
            </Btn>
          </div>
        }
      />

      <div className="live-admin">
        <Panel className="live-admin-left">
          <div className="admin-panel-head">
            <div className="label">КОМАНДЫ</div>
            <span className="label">СЧЁТ</span>
          </div>
          <div className="admin-team-list">
            {state.teams.map((t) => (
              <div
                key={t.id}
                className={`admin-team${state.currentTeamId === t.id ? " admin-team--active" : ""}`}
              >
                <span className="admin-team-n">{String(t.id).padStart(2, "0")}</span>
                <div className="admin-team-main">
                  <div className="admin-team-name">{t.name}</div>
                  <div className="admin-team-meta">этап {t.stageScore} · всего {t.score}</div>
                </div>
                <b className="gold">{t.score}</b>
              </div>
            ))}
          </div>
          <div className="admin-backup">
            <span className="label">ФАЗА</span>
            <span className="gold">{state.phase}</span>
          </div>
          <Btn className="btn--sm" onClick={() => act("reset")}>
            Сбросить игру
          </Btn>
        </Panel>

        <div className="live-admin-center">
          <Panel className="live-admin-card">
            <div className="admin-panel-head">
              <div className="label">ТЕКУЩЕЕ ДЕЛО</div>
              <span className="label">{state.phase === "reveal" ? "РАСКРЫТО" : "В ИГРЕ"}</span>
            </div>

            <div className="live-admin-card-body">
              <img className="live-admin-portrait" src={card.portrait} alt={card.person.name} />
              <div className="live-admin-info">
                <div className="case-name live-admin-name">{card.person.name}</div>
                <div className="case-sub">{card.role}</div>
                <div className="live-admin-fields">
                  {card.fields.map((f) => (
                    <div key={f.label} className={`field${f.error ? " field--wrong" : ""}`}>
                      <div className="label">{f.label}</div>
                      <div className="field-value">{f.value}</div>
                      {f.error && <div className="live-correct">Ошибка. Верно: {f.correct}</div>}
                    </div>
                  ))}
                </div>
                {card.answerMode === "photo" && answer?.options && (
                  <div className="live-admin-fields">
                    <div className="label">ВАРИАНТЫ ДЛЯ КОМАНДЫ</div>
                    {answer.options.map((o) => (
                      <div key={o.id} className={`field${o.correct ? " field--wrong" : ""}`}>
                        <div className="field-value">
                          {o.label} {o.correct ? "— верно" : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {state.phase === "reveal" && <div className="live-admin-reveal">{card.reveal}</div>}
              </div>
            </div>

            <div className="admin-controls">
              <Btn onClick={() => act("prev")}>Назад</Btn>
              <Btn variant="primary" onClick={() => act("next")}>
                Дальше
              </Btn>
              <Btn onClick={() => act("start")}>Старт</Btn>
              <Btn onClick={() => act("pause")}>Пауза</Btn>
              <Btn onClick={() => act("resetTimer")}>Сброс таймера</Btn>
              <Btn onClick={() => act("reveal")}>Раскрыть</Btn>
            </div>

            <div className="admin-controls admin-controls--tight">
              <Btn className="btn--sm" onClick={() => act(state.openToAll ? "close" : "open")}>
                {state.openToAll ? "Закрыть приём" : "Открыть приём"}
              </Btn>
              <Btn className="btn--sm" onClick={() => window.open("/demo", "_blank")}>
                Открыть демо
              </Btn>
              <Btn className="btn--sm" onClick={() => act("setCard", { index: 0 })}>
                В начало
              </Btn>
            </div>
          </Panel>

          <Panel className="live-admin-voice">
            <div className="admin-panel-head">
              <div className="label">ЭФИР · PIPER</div>
              <span className="label">РУЧНОЙ ЗАПУСК</span>
            </div>
            <div className="admin-controls admin-controls--tight">
              <Btn className="btn--sm" onClick={() => act("voice", { file: "round_intro.mp3" })}>
                Интро
              </Btn>
              <Btn className="btn--sm" onClick={() => act("voice", { file: "card.mp3" })}>
                Карточка
              </Btn>
              <Btn className="btn--sm" onClick={() => act("voice", { file: "reveal.mp3" })}>
                Раскрытие
              </Btn>
              <Btn className="btn--sm" onClick={() => act("voice", { file: "results.mp3" })}>
                Итоги
              </Btn>
            </div>
          </Panel>
        </div>

        <div className="live-admin-right">
          <Panel className="live-admin-answers">
            <div className="admin-panel-head">
              <div className="label">ОТВЕТЫ НА ДЕЛО</div>
              <span className="label">{answers.length} / 6</span>
            </div>
            {answers.length === 0 && <div className="muted">Пока нет ответов.</div>}
            {answers.map((a) => {
              const team = state.teams.find((t) => t.id === a.teamId);
              return (
                <div className="live-answer-row" key={a.teamId}>
                  <div className="live-answer-top">
                    <b>{team?.name || `Команда ${a.teamId}`}</b>
                    <span className="gold">{a.score} / 3</span>
                  </div>
                  <div className="live-answer-text">{a.text || a.fieldId || "—"}</div>
                  <div className="live-answer-score">
                    <span className="label">ЖЮРИ</span>
                    {[0, 1, 3].map((s) => (
                      <button
                        key={s}
                        onClick={() =>
                          act("manualScore", { teamId: a.teamId, cardId: card.id, score: s })
                        }
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </Panel>

          <Panel className="live-admin-log">
            <div className="label">ПОДСКАЗКА ОПЕРАТОРУ</div>
            <div className="live-admin-tip">
              1. «Старт» — команды видят дело и таймер.
              <br />
              2. Команда отправляет ответ на своём экране.
              <br />
              3. «Раскрыть» — покажите ошибку и включите озвучку.
              <br />
              4. «Дальше» — следующее дело.
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
