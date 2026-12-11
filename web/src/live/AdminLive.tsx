import { useState } from "react";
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
  const [betTeamId, setBetTeamId] = useState<number | "">("");
  const [betAmount, setBetAmount] = useState(2);
  const [penaltyTeamId, setPenaltyTeamId] = useState<number | "">("");
  const [penaltyAmount, setPenaltyAmount] = useState(-1);

  if (!state) return <div className="live-loading">Подключение к серверу…</div>;

  const card = state.card;
  const answers = state.answers || [];
  const answer = card.answer as Answer | undefined;
  const betTeam = state.teams.find((t) => t.id === state.bet?.teamId);
  const eligibleTeam = state.teams.find((t) => t.id === state.bet?.eligibleTeamId);
  const interceptTeam = state.teams.find((t) => t.id === state.intercept?.teamId);
  const allCues = state.voiceCatalog
    ? Array.from(
        new Set([
          ...(state.voiceCatalog.opening || []),
          ...state.voiceCatalog.intro,
          ...state.voiceCatalog.cards,
          ...state.voiceCatalog.reveals,
          ...state.voiceCatalog.scores,
          ...state.voiceCatalog.timer,
          ...state.voiceCatalog.results,
          ...state.voiceCatalog.report,
          ...(state.voiceCatalog.intercepts || []),
          ...(state.voiceCatalog.bets || []),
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
                  <div className="admin-team-name">
                    {t.name} {!t.active && <span className="muted">· выбыл</span>}
                  </div>
                  <div className="admin-team-meta">
                    {t.online ? "на связи" : "нет связи"} · этап {t.stageScore} · всего {t.score}
                  </div>
                </div>
                {!t.active ? (
                  <Btn className="btn--sm" onClick={() => act("setActive", { teamId: t.id, active: true })}>
                    Вернуть
                  </Btn>
                ) : (
                  <b className="gold">{t.score}</b>
                )}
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
              <Btn onClick={() => act("finishStage")}>Итоги и выбывание</Btn>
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

          {(card.intercept || card.bet) && (
            <Panel className="live-admin-voice">
              <div className="admin-panel-head">
                <div className="label">СПЕЦПРАВИЛА КАРТОЧКИ</div>
                <span className="label">{card.intercept ? "ПЕРЕХВАТ" : "СТАВКА"}</span>
              </div>

              {card.intercept && (
                <>
                  <div className="live-admin-note">
                    Перехват: 30 секунд, 1 балл за место ошибки. Нажмите на команду,
                    которая забрала карточку.
                  </div>
                  <div className="admin-controls admin-controls--tight">
                    {state.teams.filter((t) => t.active).map((t) => (
                      <Btn
                        key={t.id}
                        className="btn--sm"
                        variant={state.intercept?.teamId === t.id ? "primary" : ""}
                        onClick={() => act("setIntercept", { teamId: t.id })}
                      >
                        {t.name}
                      </Btn>
                    ))}
                  </div>
                  <div className="live-admin-note">
                    {interceptTeam ? `Забрал: ${interceptTeam.name}` : "Пока никто не забрал."}
                  </div>
                </>
              )}

              {card.bet && (
                <>
                  <div className="live-admin-note">
                    Ставка: играет команда с меньшим счётом этапа
                    {eligibleTeam ? ` — ${eligibleTeam.name}` : ""}. До 3 баллов.
                  </div>
                  <div className="admin-controls admin-controls--tight">
                    <select
                      className="input live-select"
                      value={betTeamId || state.bet?.teamId || state.bet?.eligibleTeamId || ""}
                      onChange={(e) => setBetTeamId(Number(e.target.value))}
                    >
                      {state.teams.filter((t) => t.active).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <select
                      className="input live-select"
                      value={betAmount}
                      onChange={(e) => setBetAmount(Number(e.target.value))}
                    >
                      {[1, 2, 3].map((n) => (
                        <option key={n} value={n}>
                          {n} балл(а)
                        </option>
                      ))}
                    </select>
                    <Btn
                      className="btn--sm"
                      variant="primary"
                      disabled={!betTeamId && !state.bet?.teamId && !state.bet?.eligibleTeamId}
                      onClick={() =>
                        act("setBet", {
                          teamId: Number(betTeamId || state.bet?.teamId || state.bet?.eligibleTeamId),
                          amount: betAmount,
                        })
                      }
                    >
                      Объявить ставку
                    </Btn>
                  </div>
                  <div className="live-admin-note">
                    {betTeam
                      ? `Ставка: ${betTeam.name}, ${state.bet?.amount} б. ${
                          state.bet?.applied ? "(уже зачтена)" : ""
                        }`
                      : "Ставка ещё не объявлена."}
                  </div>
                  {betTeam && !state.bet?.applied && (
                    <div className="admin-controls admin-controls--tight">
                      <Btn className="btn--sm" onClick={() => act("settleBet", { correct: true })}>
                        Зачесть: +{(state.bet?.amount || 0) * 2}
                      </Btn>
                      <Btn className="btn--sm" onClick={() => act("settleBet", { correct: false })}>
                        Не зачесть: −{state.bet?.amount || 0}
                      </Btn>
                    </div>
                  )}
                </>
              )}
            </Panel>
          )}

          <Panel className="live-admin-voice">
            <div className="admin-panel-head">
              <div className="label">ОЗВУЧКА · УТВЕРЖДЁН · DMITRY</div>
              <span className="label">{state.autoVoice ? "АВТО" : "РУЧНО"}</span>
            </div>
            <div className="live-admin-note">
              Голос утверждён: Edge TTS Dmitry, вариант 02 (без меток, pitch −8 Гц,
              темп 105 слов/мин). Все реплики этапа 1 — в приложении.
            </div>
            <div className="admin-controls admin-controls--tight">
              <Btn className="btn--sm" onClick={() => act("opening")}>
                Открытие
              </Btn>
              <Btn className="btn--sm" onClick={() => act("voiceStop")}>
                Стоп
              </Btn>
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
                    <span className="gold">
                      {card.bet
                        ? a.correct
                          ? "верно"
                          : "мимо"
                        : `${a.score} / ${card.intercept ? 1 : 3}`}
                    </span>
                  </div>
                  <div className="live-answer-text">{a.text || a.fieldId || "—"}</div>
                  {!card.bet && (
                    <div className="live-answer-score">
                      <span className="label">ЖЮРИ</span>
                      {(card.intercept ? [0, 1] : [0, 1, 3]).map((s) => (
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
                  )}
                </div>
              );
            })}
          </Panel>

          <Panel className="live-admin-answers">
            <div className="admin-panel-head">
              <div className="label">ШТРАФЫ И БОНУСЫ</div>
              <span className="label">ВРУЧНУЮ</span>
            </div>
            <div className="admin-controls admin-controls--tight">
              <select
                className="input live-select"
                value={penaltyTeamId}
                onChange={(e) => setPenaltyTeamId(Number(e.target.value))}
              >
                <option value="">Команда…</option>
                {state.teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <select
                className="input live-select"
                value={penaltyAmount}
                onChange={(e) => setPenaltyAmount(Number(e.target.value))}
              >
                {[-3, -2, -1, 1, 2, 3, 6].map((n) => (
                  <option key={n} value={n}>
                    {n > 0 ? `+${n}` : n}
                  </option>
                ))}
              </select>
              <Btn
                className="btn--sm"
                onClick={() =>
                  act("manualAdjust", {
                    teamId: Number(penaltyTeamId),
                    amount: penaltyAmount,
                    cardId: card.id,
                  })
                }
                disabled={!penaltyTeamId}
              >
                Применить
              </Btn>
            </div>
            <div className="live-admin-note">
              Подсказки:{" "}
              {(state.hints || []).length
                ? (state.hints || [])
                    .map((h) => `${state.teams.find((t) => t.id === h.teamId)?.name}: ${h.used}`)
                    .join(" · ")
                : "пока никто не брал"}
            </div>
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
              <br />
              5. Подсказка: команда нажимает кнопку, счёт −1.
              <br />
              6. Карточка 7 — «Забрать перехват» на экране команды.
              <br />
              7. Карточка 8 — объявите ставку до 3 баллов.
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
