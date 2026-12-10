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
  const allCues = state.voiceCatalog
    ? Array.from(
        new Set([
          ...state.voiceCatalog.intro,
          ...state.voiceCatalog.cards,
          ...state.voiceCatalog.reveals,
          ...state.voiceCatalog.scores,
          ...state.voiceCatalog.timer,
          ...state.voiceCatalog.results,
          ...state.voiceCatalog.report,
        ]),
      )
    : [];
  const adminFields = [...card.fields].sort(
    (a, b) => Number(Boolean(b.error)) - Number(Boolean(a.error)),
  );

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
                  {adminFields.map((f) => (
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
              <div className="label">ОЗВУЧКА · ЧЕРНОВОЙ PIPER</div>
              <span className="label">{state.autoVoice ? "АВТО" : "РУЧНО"}</span>
            </div>
            <div className="live-admin-note">
              Голос не утверждён. Финальная озвучка — в папке <b>voiceover/</b>
              (Edge TTS Dmitry). Piper здесь — только для проверки механики.
            </div>
            <div className="admin-controls admin-controls--tight">
              <Btn className="btn--sm" onClick={() => act("intro")}>
                Интро этапа
              </Btn>
              <Btn className="btn--sm" onClick={() => act("cardVoice")}>
                Карточка
              </Btn>
              <Btn className="btn--sm" onClick={() => act("hint1")}>
                Подсказка 1
              </Btn>
              <Btn className="btn--sm" onClick={() => act("hint2")}>
                Подсказка 2
              </Btn>
              <Btn className="btn--sm" onClick={() => act("revealVoice")}>
                Раскрытие
              </Btn>
              <Btn className="btn--sm" onClick={() => act("cue", { id: "timeup" })}>
                Время вышло
              </Btn>
              <Btn className="btn--sm" onClick={() => act("results")}>
                Итоги
              </Btn>
              <Btn className="btn--sm" onClick={() => act("toggleAutoVoice")}>
                {state.autoVoice ? "Авто вкл" : "Авто выкл"}
              </Btn>
            </div>
            <div className="admin-controls admin-controls--tight">
              <select
                className="input live-select"
                value=""
                onChange={(e) => e.target.value && act("cue", { id: e.target.value })}
              >
                <option value="">Выбрать фразу…</option>
                {allCues.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            </div>
            <div className="admin-divider" />
            <div className="admin-panel-head">
              <div className="label">МУЗЫКА ТАЙМЕРА</div>
              <span className="label">{state.music?.playing ? "ИГРАЕТ" : "СТОП"}</span>
            </div>
            <div className="admin-controls admin-controls--tight">
              <select
                className="input live-select"
                value={state.music?.track || ""}
                onChange={(e) => act("musicTrack", { track: e.target.value })}
              >
                {(state.music?.tracks || []).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <Btn className="btn--sm" onClick={() => act("musicOn")}>
                Вкл
              </Btn>
              <Btn className="btn--sm" onClick={() => act("musicOff")}>
                Выкл
              </Btn>
              <input
                className="live-volume"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={state.music?.volume ?? 0.35}
                onChange={(e) => act("musicVolume", { volume: Number(e.target.value) })}
              />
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
