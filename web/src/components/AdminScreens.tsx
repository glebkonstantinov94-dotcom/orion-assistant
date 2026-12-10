import { Btn, Panel, Screen, TopBar } from "./ui";
import { NARRATION, REVIEW_QUEUE, TEAMS } from "../data/mock";

export function AdminDashboardScreen() {
  return (
    <Screen app>
      <TopBar
        kicker="ПУЛЬТ · ЭТАП 2 · КАРТОЧКА 10 / 15"
        title="УПРАВЛЕНИЕ"
        subtitle="6 команд · 4 активны · 1 выбыла · 1 завершила"
        timer="01:00"
        timerLabel="ОСТАЛОСЬ"
      />
      <div className="admin-layout">
        <Panel className="admin-teams">
          <div className="admin-panel-head">
            <div className="label">КОМАНДЫ</div>
            <span className="label">ПРОГРЕСС</span>
          </div>
          <div className="admin-team-list">
            {TEAMS.map((t) => (
              <div key={t.id} className={`admin-team${t.id === 1 ? " admin-team--active" : ""}${!t.active ? " admin-team--off" : ""}`}>
                <span className="admin-team-n">{String(t.id).padStart(2, "0")}</span>
                <div className="admin-team-main">
                  <div className="admin-team-name">{t.name}</div>
                  <div className="admin-team-meta">этап {t.stage} · всего {t.total}</div>
                </div>
                <span className={`admin-dot${t.active ? "" : " admin-dot--off"}`} />
              </div>
            ))}
          </div>
          <div className="admin-backup">
            <span className="label">РЕЗЕРВ</span>
            <span className="green">СНАПШОТ 12:04:31</span>
          </div>
        </Panel>

        <div className="admin-center">
          <Panel className="admin-stage">
            <div className="admin-stage-top">
              <div>
                <div className="label">ТЕКУЩАЯ ФАЗА</div>
                <div className="admin-stage-title">Обсуждение карточки</div>
              </div>
              <div className="admin-timer">01:00</div>
            </div>
            <div className="admin-controls">
              <Btn variant="primary">Дальше</Btn>
              <Btn>Назад</Btn>
              <Btn>Пауза</Btn>
              <Btn>Сброс таймера</Btn>
              <Btn variant="danger">Техническая пауза</Btn>
            </div>
            <div className="admin-stage-meta">
              <div><span className="label">ЭТАП</span><b>02 · Где логика?</b></div>
              <div><span className="label">КАРТОЧКА</span><b>10 / 15</b></div>
              <div><span className="label">ПРИЁМ ОТВЕТОВ</span><b className="green">ОТКРЫТ</b></div>
            </div>
          </Panel>

          <Panel className="admin-journal">
            <div className="admin-panel-head">
              <div className="label">ЖУРНАЛ</div>
              <span className="label">ПОСЛЕДНИЕ СОБЫТИЯ</span>
            </div>
            <div className="journal-lines">
              {[
                ["12:04:31", "stage.timer.start", "админ"],
                ["12:04:12", "score.approved", "жюри"],
                ["12:03:58", "submission.received", "ПУЛЬСАР"],
                ["12:03:41", "narration.played", "демо"],
              ].map(([time, type, who]) => (
                <div key={time} className="journal-line">
                  <span className="mono dim">{time}</span>
                  <span className="mono">{type}</span>
                  <span className="dim">{who}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="admin-side">
          <Panel className="admin-review">
            <div className="admin-panel-head">
              <div className="label">ОЧЕРЕДЬ ПРОВЕРКИ</div>
              <span className="gold">3</span>
            </div>
            {REVIEW_QUEUE.map((r) => (
              <div key={r.id} className="review-mini">
                <div className="review-mini-top">
                  <b>{r.team}</b>
                  <span className={`review-badge ${r.status === "suggested" ? "green" : "gold"}`}>
                    {r.status === "suggested" ? "ПРЕДЛОЖЕНИЕ" : "НУЖНО ЖЮРИ"}
                  </span>
                </div>
                <div className="review-mini-score">{r.suggested} / {r.max}</div>
                <div className="review-mini-task">{r.task}</div>
              </div>
            ))}
            <Btn className="btn--sm">Открыть очередь</Btn>
          </Panel>

          <Panel className="admin-broadcast">
            <div className="admin-panel-head">
              <div className="label">ЭФИР</div>
              <span className="label">PIPER · RU</span>
            </div>
            <div className="narration-list">
              {NARRATION.map((n) => (
                <div key={n.id} className={`narration-line narration-line--${n.status}`}>
                  <span className="narration-dot" />
                  <span>{n.text}</span>
                </div>
              ))}
            </div>
            <div className="admin-controls admin-controls--tight">
              <Btn className="btn--sm">Повторить</Btn>
              <Btn className="btn--sm">Пропустить</Btn>
              <Btn className="btn--sm" variant="ghost">Мьют</Btn>
            </div>
            <div className="admin-divider" />
            <div className="admin-panel-head">
              <div className="label">МУЗЫКА</div>
              <span className="label">−8 ДБ ПРИ РЕЧИ</span>
            </div>
            <div className="music-row">
              <span>ORION · DRIFT</span>
              <div className="music-bar"><i style={{ width: "62%" }} /></div>
              <span className="mono">62%</span>
            </div>
          </Panel>
        </div>
      </div>
    </Screen>
  );
}

export function JuryQueueScreen() {
  const selected = REVIEW_QUEUE[1];
  return (
    <Screen app>
      <TopBar
        kicker="ЖЮРИ · ОЧЕРЕДЬ ПРОВЕРКИ"
        title="ПРОВЕРКА ОТВЕТОВ"
        subtitle="3 ожидают · 0 спорных · 1 утверждён"
        right={<div className="chat-status"><i /> СИНХРОНИЗАЦИЯ</div>}
      />
      <div className="jury-layout">
        <Panel className="jury-list">
          <div className="admin-panel-head">
            <div className="label">ОЧЕРЕДЬ</div>
            <span className="label">ПО ВРЕМЕНИ</span>
          </div>
          {REVIEW_QUEUE.map((r, i) => (
            <div key={r.id} className={`jury-item${i === 1 ? " jury-item--active" : ""}`}>
              <div className="jury-item-top">
                <b>{r.team}</b>
                <span className={`review-badge ${r.status === "suggested" ? "green" : "gold"}`}>
                  {r.status === "suggested" ? "ИИ" : "ЖЮРИ"}
                </span>
              </div>
              <div className="jury-item-task">{r.task}</div>
              <div className="jury-item-score">{r.suggested} / {r.max} · {Math.round(r.confidence * 100)}%</div>
            </div>
          ))}
        </Panel>

        <Panel className="jury-main">
          <div className="jury-main-head">
            <div>
              <div className="label">ОТВЕТ · {selected.team}</div>
              <div className="jury-task">{selected.task}</div>
            </div>
            <div className="jury-score-big">{selected.suggested}<span>/{selected.max}</span></div>
          </div>
          <div className="jury-answer">
            <div className="label">ОТВЕТ КОМАНДЫ</div>
            <div className="jury-answer-text">{selected.answer}</div>
          </div>
          <div className="jury-rubric">
            <div className="label">РУБРИКА</div>
            {[
              ["Процесс назван", true],
              ["Определение", true],
              ["Этиология", true],
              ["Патогенез", false],
            ].map(([label, ok]) => (
              <div key={String(label)} className="rubric-line">
                <span className={`rubric-mark ${ok ? "green" : "red"}`}>{ok ? "✓" : "—"}</span>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <div className="jury-ai">
            <div className="label">ПРЕДПРОВЕРКА ИИ · {Math.round(selected.confidence * 100)}%</div>
            <div className="jury-ai-text">{selected.rationale}</div>
            {selected.missing.length > 0 && (
              <div className="jury-missing">Не хватает: {selected.missing.join(", ")}</div>
            )}
          </div>
        </Panel>

        <Panel className="jury-decision">
          <div className="label">РЕШЕНИЕ ЖЮРИ</div>
          <div className="jury-decision-score">
            <span className="label">БАЛЛ</span>
            <div className="jury-stepper">
              <button>−</button>
              <b>{selected.suggested}</b>
              <button>+</button>
            </div>
            <span className="label">ИЗ {selected.max}</span>
          </div>
          <label className="login-field">
            <span className="label">ПРИЧИНА ПРАВКИ</span>
            <textarea className="textarea textarea--sm" placeholder="Если меняете балл — укажите причину…" />
          </label>
          <Btn variant="primary">Утвердить</Btn>
          <Btn>Изменить и утвердить</Btn>
          <Btn variant="danger">Отклонить</Btn>
          <div className="jury-note">
            Финальный балл меняется только после утверждения. Все действия — в журнале.
          </div>
        </Panel>
      </div>
    </Screen>
  );
}
