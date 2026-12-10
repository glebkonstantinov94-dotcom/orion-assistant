import { Board, Btn, Chip, Orbit, Panel, Screen, TopBar } from "./ui";
import { TEAMS } from "../data/mock";

function Field({ label, value, wrong }: { label: string; value: string; wrong?: boolean }) {
  return (
    <div className={`field${wrong ? " field--wrong" : ""}`}>
      <div className="label">{label}</div>
      <div className="field-value">{value}</div>
    </div>
  );
}

export function OpeningScreen() {
  return (
    <Screen className="opening">
      <div className="top">
        <div>
          <div className="kicker">ПРЯМОЙ ЭФИР · БОРТОВОЙ ЖУРНАЛ · 19:12:2026</div>
          <div className="title title--hero">
            ЦАРЬ
            <br />
            ГОРЫ <span className="gold">2.0</span>
          </div>
          <div className="opening-sub">ЭКСПЕДИЦИЯ ∞</div>
          <p className="opening-copy">
            Шесть экипажей. Пять этапов. Одна вершина.
            <br />
            Архив вскрыт. В каждой папке — своя ложь.
          </p>
          <div className="opening-actions">
            <Btn variant="primary">Начать экспедицию</Btn>
            <Btn>Правила</Btn>
          </div>
        </div>
        <div className="opening-orbit">
          <Orbit />
        </div>
      </div>
      <div className="opening-bottom">
        <div className="label">НА СТАРТЕ — ШЕСТЬ ЭКИПАЖЕЙ</div>
        <div className="opening-chips">
          {TEAMS.map((t) => (
            <Chip key={t.id} n={t.id} name={t.name} score={t.total} />
          ))}
        </div>
        <div className="opening-route">
          <span>6</span> → <span>5</span> → <span>4</span> → <span>3</span> → <span>2</span>
          <em>ФИНАЛ · ДВЕ КОМАНДЫ</em>
        </div>
      </div>
    </Screen>
  );
}

export function CaseScreen() {
  return (
    <Screen>
      <TopBar
        kicker="ЭТАП 1 · КАРТОЧКА 05 / 08"
        title="ИСПРАВЛЕННОМУ ВЕРИТЬ"
        timer="00:45"
        timerLabel="ДО КОНЦА ДЕЛА"
        total={8}
        current={5}
      />
      <div className="case-grid">
        <Panel className="portrait-panel">
          <div className="portrait-placeholder">
            <span>ПОРТРЕТ</span>
            <strong>ОН</strong>
          </div>
          <div className="portrait-caption">
            <span className="label">НАСОНКИН О. С.</span>
            <span className="label">05 / 08</span>
          </div>
        </Panel>
        <Panel className="case-dossier">
          <div className="label">КАРТОЧКА · ЭПИЗОД ПЕРВЫЙ</div>
          <h1 className="case-name">НАСОНКИН</h1>
          <div className="case-sub">Олег Сергеевич · заведующий кафедрой 1988–1993</div>
          <div className="case-fields">
            <Field label="ВОИНСКОЕ ЗВАНИЕ" value="генерал-лейтенант медицинской службы" />
            <Field label="ГОДЫ ЗАВЕДОВАНИЯ" value="1988–1993" />
            <Field label="ВКЛАД" value="Доказал ошибочность нервно-рефлекторной теории травматического шока" />
          </div>
          <div className="case-actions">
            <Btn className="btn--sm">1 подсказка</Btn>
            <Btn className="btn--sm">2 подсказка</Btn>
            <span className="case-hint">В ДЕЛЕ ОДНА ОШИБКА — НАЙДИТЕ И ИСПРАВЬТЕ</span>
          </div>
        </Panel>
      </div>
      <div className="case-footer">
        <span className="label">СЛОЖНОСТЬ ★★★</span>
        <span className="label">ХОД · ЭКИПАЖ 2</span>
      </div>
    </Screen>
  );
}

export function RevealScreen() {
  return (
    <Screen>
      <TopBar
        kicker="ЭТАП 1 · РАСКРЫТИЕ 05 / 08"
        title="ИСПРАВЛЕННОМУ ВЕРИТЬ"
        timer="00:00"
        timerLabel="ВРЕМЯ ВЫШЛО"
        total={8}
        current={5}
      />
      <div className="case-grid">
        <Panel className="portrait-panel">
          <div className="portrait-placeholder portrait-placeholder--real">
            <span>ПОДЛИННИК</span>
            <strong>ОН</strong>
          </div>
          <div className="portrait-caption">
            <span className="label">ПОДЛИННЫЙ ПОРТРЕТ</span>
            <span className="label">05 / 08</span>
          </div>
        </Panel>
        <Panel className="case-dossier">
          <div className="label">РАСКРЫТИЕ · ЧТО БЫЛО НЕ ТАК</div>
          <h1 className="case-name">НАСОНКИН</h1>
          <div className="case-sub">Олег Сергеевич · заведующий кафедрой 1988–1993</div>
          <div className="case-fields">
            <Field label="ВОИНСКОЕ ЗВАНИЕ" value="генерал-лейтенант медицинской службы" wrong />
            <Field label="ВЕРНО" value="генерал-лейтенант носит три генеральские звезды; на портрете — четыре малые, капитанские." />
            <div className="why">
              <div className="label">ПОЧЕМУ</div>
              <div className="value">
                Ошибка не в записи, а в изображении. Запись верна; звёзды на погонах подменены.
              </div>
            </div>
          </div>
          <div className="stamp reveal-stamp">ИСПРАВЛЕННОМУ ВЕРИТЬ</div>
        </Panel>
      </div>
    </Screen>
  );
}

export function CardScreen() {
  return (
    <Screen>
      <TopBar
        kicker="ЭТАП 2 · КАРТОЧКА 10 / 15"
        title="ГДЕ ЛОГИКА?"
        timer="01:00"
        timerLabel="НА ОБСУЖДЕНИЕ"
        total={15}
        current={10}
      />
      <div className="card-stage">
        <div className="card-vertical label">СЕКТОР 10 · КЛИНИЧЕСКАЯ СЦЕНА</div>
        <Panel className="card-frame">
          <div className="card-kicker">
            <span className="label">СЦЕНА</span>
            <span className="label">10 / 15</span>
          </div>
          <div className="card-image">
            <div className="card-image-inner">
              <span>КЛИНИЧЕСКАЯ СЦЕНА</span>
              <strong>РУКА-«КОПЬЁ»</strong>
            </div>
          </div>
          <div className="card-bottom">
            <div>
              <div className="label">ЧТО ЗА ПРОЦЕСС?</div>
              <div className="card-question">Почему манжета вызывает спазм кисти?</div>
            </div>
            <div className="label">ОТВЕТ УСТНО</div>
          </div>
        </Panel>
      </div>
    </Screen>
  );
}

export function OddOneOutScreen() {
  const options = [
    { letter: "A", text: "Гистамин", active: false },
    { letter: "B", text: "Брадикинин", active: false },
    { letter: "C", text: "Кортизол", active: true },
    { letter: "D", text: "Простагландин E2", active: false },
    { letter: "E", text: "Лейкотриен B4", active: false },
  ];
  return (
    <Screen>
      <TopBar
        kicker="ЭТАП 3 · ЗАДАНИЕ 07 / 20"
        title="ПЯТЫЙ ЛИШНИЙ"
        timer="00:30"
        timerLabel="НА ЗАДАНИЕ"
        total={20}
        current={7}
      />
      <div className="odd-layout">
        <div className="odd-progress">
          {Array.from({ length: 20 }, (_, i) => (
            <i key={i} className={i < 6 ? "done" : i === 6 ? "current" : ""} />
          ))}
        </div>
        <div className="odd-main">
          <div className="label">МЕДИАТОРЫ ОСТРОГО ВОСПАЛЕНИЯ</div>
          <h2 className="odd-question">Кто здесь лишний?</h2>
          <div className="odd-options">
            {options.map((o) => (
              <div key={o.letter} className={`odd-option${o.active ? " odd-option--active" : ""}`}>
                <span className="odd-letter">{o.letter}</span>
                <span>{o.text}</span>
                {o.active && <span className="odd-check">✓</span>}
              </div>
            ))}
          </div>
          <div className="odd-footer">
            <span className="label">КАРТОЧКИ A–E · ОДИН ЛИШНИЙ</span>
            <span className="label">2 БАЛЛА + 1 ЗА ОБЪЯСНЕНИЕ</span>
          </div>
        </div>
      </div>
    </Screen>
  );
}

export function SeaBattleScreen() {
  return (
    <Screen>
      <TopBar
        kicker="ЭТАП 4 · ХОД 12 / 24"
        title="МОРСКОЙ БОЙ"
        timer="00:30"
        timerLabel="НА ДУЭЛЬ"
        total={24}
        current={12}
        right={<div className="sea-note label">3 ПОЛЯ · 12 ДУЭЛЕЙ</div>}
      />
      <div className="sea-layout">
        <div className="sea-boards">
          <Board label="ЭКИПАЖ 1" active />
          <Board label="ЭКИПАЖ 2" />
          <Board label="ЭКИПАЖ 3" />
        </div>
        <Panel className="sea-panel">
          <div className="label">ДУЭЛЬ ЗА КОРАБЛЬ</div>
          <div className="sea-type">КРЕЙСЕР · 2 БАЛЛА</div>
          <div className="sea-question">Схема патогенеза: заполните пропуски</div>
          <div className="sea-timer">00:30</div>
          <Btn variant="primary">Ответить</Btn>
          <div className="sea-hint">
            <div className="label">ПОСЛЕ ОТВЕТА</div>
            <div className="value">Верно — корабль отведён, +1. Неверно — потоплен.</div>
          </div>
        </Panel>
      </div>
      <div className="sea-legend">
        <span><i className="lg lg--closed" /> ЗАКРЫТА</span>
        <span><i className="lg lg--hit" /> ПОПАДАНИЕ</span>
        <span><i className="lg lg--miss" /> ПРОМАХ</span>
        <span><i className="lg lg--away" /> ОТВЕДЁН</span>
      </div>
    </Screen>
  );
}

export function FinalScreen() {
  return (
    <Screen>
      <TopBar
        kicker="ФИНАЛ · СЕКТОР 3 / 6"
        title="ПОСЛЕДНИЙ СЕКТОР"
        timer="01:00"
        timerLabel="НА СЕКТОР"
        total={6}
        current={3}
        right={<div className="sea-note label">2 ЭКИПАЖА · СЧЁТ С НУЛЯ</div>}
      />
      <div className="final-layout">
        <Panel className="final-patient">
          <div className="label">ПАЦИЕНТ</div>
          <div className="final-name">БОЕЦ</div>
          <div className="final-age">24 года</div>
          <div className="final-vitals">
            <div><span className="label">АД</span><b>80/50</b></div>
            <div><span className="label">ЧСС</span><b>130</b></div>
            <div><span className="label">SpO₂</span><b>92</b></div>
            <div><span className="label">Т</span><b>35,2</b></div>
          </div>
          <div className="final-red">
            <span className="label">КРАСНЫЙ ФЛАГ</span>
            <div className="value">Множественная травма. Дыхание 40. Кожа холодная, липкая.</div>
          </div>
        </Panel>
        <div className="final-right">
          <Panel className="final-labs">
            <div className="label">ЛАБОРАТОРИЯ · 12 ПОКАЗАТЕЛЕЙ</div>
            <div className="final-lab-grid">
              {[
                ["pH", "7,22"], ["PaCO₂", "28"], ["PaO₂", "72"], ["HCO₃", "11"],
                ["Лактат", "6,0"], ["Глюкоза", "6,0"], ["Na⁺", "138"], ["K⁺", "4,2"],
                ["Hb", "85"], ["Ht", "26"], ["Лейкоциты", "19"], ["Тромбоциты", "90"],
              ].map(([k, v]) => (
                <div key={k} className="final-lab">
                  <span className="label">{k}</span>
                  <b>{v}</b>
                </div>
              ))}
            </div>
          </Panel>
          <div className="final-sectors">
            {[
              ["01", "ОБЪЁМ"],
              ["02", "НАСОС"],
              ["03", "КРОВЬ"],
              ["04", "ПОЧКИ"],
              ["05", "ДЫХАНИЕ"],
              ["06", "ТАКТИКА"],
            ].map(([n, t], i) => (
              <div key={n} className={`sector${i === 2 ? " sector--active" : ""}`}>
                <span className="label">{n}</span>
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Screen>
  );
}

export function ScoreboardScreen() {
  const max = Math.max(...TEAMS.map((t) => t.total));
  return (
    <Screen>
      <TopBar
        kicker="ИТОГИ ЭТАПА 3"
        title="ТАБЛО ЭКИПАЖЕЙ"
        subtitle="3 экипажа продолжают путь · один покидает экспедицию"
        right={<div className="score-ghost">03</div>}
      />
      <div className="score-rows">
        {TEAMS.map((t) => (
          <div
            key={t.id}
            className={`score-row${t.active ? "" : " score-row--old"}${t.id === 6 ? " score-row--elim" : ""}`}
          >
            <div className="score-rank">{String(t.place).padStart(2, "0")}</div>
            <div className="score-name">{t.name}</div>
            <div className="score-stage">
              <span className="label">ЭТАП</span>
              <b>{t.stage}</b>
            </div>
            <div className="score-total">
              <b>{t.total}</b>
              <span className="label">ВСЕГО</span>
            </div>
            <div className="score-bar">
              <i style={{ width: `${(t.total / max) * 100}%` }} />
            </div>
            <div className="score-note">
              {t.id === 6 ? "ПОКИДАЕТ ЭКСПЕДИЦИЮ" : t.id === 5 ? "ВЫБЫЛ РАНЕЕ" : ""}
            </div>
          </div>
        ))}
      </div>
      <div className="score-footer">
        <div>
          <div className="label gold">СЛЕДУЮЩИЙ ЭТАП</div>
          <div className="score-next">МОРСКОЙ БОЙ · 3 ПОЛЯ · 12 ДУЭЛЕЙ</div>
        </div>
        <Btn variant="primary">Продолжить</Btn>
      </div>
    </Screen>
  );
}
