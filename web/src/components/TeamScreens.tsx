import { useEffect, useRef, useState } from "react";
import { Btn, Panel, Screen, TopBar } from "./ui";
import { CHAT, CURRENT_TEAM, TASK } from "../data/mock";

export function LoginScreen() {
  const [mode, setMode] = useState("team");
  return (
    <Screen app className="login-screen">
      <div className="login-layout">
        <div className="login-brand">
          <div className="kicker">БОРТОВОЙ ЖУРНАЛ · ДОСТУП</div>
          <div className="title title--hero">
            ОРИОН
            <br />
            <span className="gold">HUD</span>
          </div>
          <p className="opening-copy">
            Платформа олимпиады «Царь горы».
            <br />
            Вход по коду команды и PIN.
          </p>
        </div>
        <Panel className="login-panel">
          <div className="login-tabs">
            {[
              ["team", "Команда"],
              ["admin", "Админ"],
              ["jury", "Жюри"],
            ].map(([id, label]) => (
              <button
                key={id}
                className={`login-tab${mode === id ? " login-tab--active" : ""}`}
                onClick={() => setMode(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="login-fields">
            <label className="login-field">
              <span className="label">{mode === "team" ? "КОД КОМАНДЫ" : "ЛОГИН"}</span>
              <input className="input" placeholder={mode === "team" ? "PULSAR-01" : "operator"} />
            </label>
            <label className="login-field">
              <span className="label">PIN</span>
              <input className="input" type="password" placeholder="••••" />
            </label>
          </div>
          <Btn variant="primary" className="login-submit">
            Войти в экспедицию
          </Btn>
          <div className="login-note label">СВЯЗЬ · LAN · БЕЗ ИНТЕРНЕТА</div>
        </Panel>
      </div>
    </Screen>
  );
}

export function TeamWaitingScreen() {
  return (
    <Screen app>
      <TopBar
        kicker="ЭТАП 2 · ОЖИДАНИЕ СТАРТА"
        title="ГДЕ ЛОГИКА?"
        subtitle="Экипаж «Пульсар» · капитан Иванов"
        timer="00:00"
        timerLabel="СТАРТ ПО КОМАНДЕ"
        total={15}
        current={1}
      />
      <div className="wait-layout">
        <Panel className="wait-main">
          <div className="label">ТЕКУЩИЙ ЭТАП</div>
          <div className="wait-stage">02</div>
          <div className="wait-title">«Где логика?»</div>
          <div className="wait-copy">
            Ждите команды администратора. Как только этап начнётся, задание появится
            на этом экране, а таймер запустится автоматически.
          </div>
          <div className="wait-meta">
            <div><span className="label">ВАШ СЧЁТ</span><b>51</b></div>
            <div><span className="label">МЕСТО</span><b>01</b></div>
            <div><span className="label">ОТРЫВ</span><b>+4</b></div>
          </div>
        </Panel>
        <Panel className="wait-side">
          <div className="label">ПОМОЩНИК</div>
          <div className="wait-assistant">
            <div className="assistant-orb" />
            <div>
              <div className="wait-assistant-title">Орион на связи</div>
              <div className="muted">Повторит правила и критерии. Не подсказывает ответы.</div>
            </div>
          </div>
          <Btn variant="ghost">Открыть чат</Btn>
          <div className="wait-divider" />
          <div className="label">ПРАВИЛА ЭТАПА</div>
          <ul className="wait-rules">
            <li>20 секунд на просмотр</li>
            <li>60 секунд на обсуждение</li>
            <li>4 балла + 1 за показатель</li>
            <li>2 подсказки по −1 баллу</li>
          </ul>
        </Panel>
      </div>
    </Screen>
  );
}

export function TeamTaskScreen() {
  const [answer, setAnswer] = useState("");
  return (
    <Screen app>
      <TopBar
        kicker={TASK.kicker}
        title={TASK.title}
        subtitle={TASK.scene}
        timer={TASK.timer}
        timerLabel="НА ОБСУЖДЕНИЕ"
        total={TASK.total}
        current={TASK.index}
      />
      <div className="task-layout">
        <Panel className="task-main">
          <div className="task-scene">
            <div className="task-scene-inner">
              <span className="label">КЛИНИЧЕСКАЯ СЦЕНА</span>
              <strong>РУКА-«КОПЬЁ»</strong>
            </div>
          </div>
          <div className="task-question">
            <div className="label">ВОПРОС</div>
            <div className="task-question-text">{TASK.question}</div>
            <div className="task-hint">{TASK.hint}</div>
          </div>
        </Panel>
        <Panel className="task-answer">
          <div className="label">ВАШ ОТВЕТ</div>
          <textarea
            className="textarea"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Сформулируйте процесс, механизм и название приёма…"
          />
          <div className="task-answer-meta">
            <span className="label">ДО 4 БАЛЛОВ</span>
            <span className="label">{answer.length} / 600</span>
          </div>
          <Btn variant="primary" disabled={answer.trim().length < 10}>
            Отправить ответ
          </Btn>
          <div className="task-divider" />
          <Btn variant="ghost" className="btn--sm">Спросить помощника</Btn>
          <div className="task-warning">
            Помощник отвечает только по правилам и не выдаёт ответы на задания.
          </div>
        </Panel>
      </div>
    </Screen>
  );
}

export function TeamResultScreen() {
  return (
    <Screen app>
      <TopBar
        kicker="КАРТОЧКА 10 · ПРОВЕРЕНА"
        title="РЕЗУЛЬТАТ"
        subtitle="Экипаж «Пульсар» · «Рука-«копьё»»"
        timer="03:00"
        timerLabel="ДО СЛЕДУЮЩЕЙ"
        total={15}
        current={10}
      />
      <div className="result-layout">
        <Panel className="result-score">
          <div className="label">БАЛЛЫ ЗА КАРТОЧКУ</div>
          <div className="result-big">
            3<span>/4</span>
          </div>
          <div className="result-status green">ПРОВЕРЕНО ЖЮРИ</div>
          <div className="result-breakdown">
            <div><span className="label">ПРОЦЕСС</span><b>+1</b></div>
            <div><span className="label">ОПРЕДЕЛЕНИЕ</span><b>+1</b></div>
            <div><span className="label">ЭТИОЛОГИЯ</span><b>+1</b></div>
            <div><span className="label">ПАТОГЕНЕЗ</span><b>0</b></div>
          </div>
        </Panel>
        <Panel className="result-feedback">
          <div className="label">КОММЕНТАРИЙ ЖЮРИ</div>
          <div className="result-comment">
            Процесс и приём названы верно. Патогенез раскрыт частично: не указана роль
            ионизированного кальция в повышении нервно-мышечной возбудимости.
          </div>
          <div className="result-ai">
            <div className="label">ПРЕДПРОВЕРКА ИИ</div>
            <div className="value">3 / 4 · уверенность 0,82 · не хватает: патогенез</div>
          </div>
          <div className="result-next">
            <div className="label">ДАЛЬШЕ</div>
            <div className="score-next">КАРТОЧКА 11 · «ЖЁЛТЫЙ ГЛАЗ, ТЁМНАЯ МОЧА»</div>
          </div>
        </Panel>
      </div>
    </Screen>
  );
}

export function AssistantChatScreen() {
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  return (
    <Screen app>
      <TopBar
        kicker="ПОМОЩНИК · ТЕХНИЧЕСКИЙ КАНАЛ"
        title="ОРИОН"
        subtitle="Экипаж «Пульсар» · вопросы по правилам и этапам"
        right={<div className="chat-status"><i /> НА СВЯЗИ</div>}
      />
      <div className="chat-layout">
        <Panel className="chat-panel">
          <div className="chat-messages" ref={listRef}>
            {CHAT.map((m, i) => (
              <div key={i} className={`msg msg--${m.role}${"refusal" in m && m.refusal ? " msg--refusal" : ""}`}>
                <div className="msg-role label">{m.role === "user" ? "ЭКИПАЖ" : "ОРИОН"}</div>
                <div className="msg-bubble">
                  {m.text}
                  {"citations" in m && m.citations && m.citations.length > 0 && (
                    <div className="msg-citations">
                      {m.citations.map((c) => (
                        <span key={c} className="citation">{c}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="chat-input">
            <input
              className="input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Спросите про правила, таймер или критерии…"
            />
            <Btn variant="primary">Отправить</Btn>
          </div>
          <div className="chat-note">
            <span className="label">1 ЗАПРОС / 2 С</span>
            <span className="label">ОТВЕТЫ ТОЛЬКО ПО УТВЕРЖДЁННЫМ ПРАВИЛАМ</span>
          </div>
        </Panel>
        <Panel className="chat-side">
          <div className="label">ЧТО МОЖНО СПРОСИТЬ</div>
          <ul className="wait-rules">
            <li>Сколько времени на этап?</li>
            <li>Как начисляются баллы?</li>
            <li>Что такое перехват?</li>
            <li>Какие критерии оценки?</li>
          </ul>
          <div className="wait-divider" />
          <div className="label">ЧЕГО НЕЛЬЗЯ</div>
          <ul className="wait-rules wait-rules--red">
            <li>Просить ответ на задание</li>
            <li>Просить решить кейс</li>
            <li>Спрашивать медицинский совет</li>
          </ul>
          <div className="chat-side-note">
            На такие вопросы помощник отвечает отказом и предлагает обратиться к жюри.
          </div>
        </Panel>
      </div>
    </Screen>
  );
}
