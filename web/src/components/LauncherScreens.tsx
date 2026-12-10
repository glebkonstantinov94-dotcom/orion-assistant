import { Btn, Panel, Screen } from "./ui";

const QR_SIZE = 21;

function qrOn(x: number, y: number) {
  const finder = (ox: number, oy: number) => {
    const dx = x - ox;
    const dy = y - oy;
    if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null;
    const border = dx === 0 || dy === 0 || dx === 6 || dy === 6;
    const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
    return border || core;
  };
  const corners = [finder(0, 0), finder(14, 0), finder(0, 14)];
  for (const c of corners) if (c !== null) return c;
  return ((x * 7 + y * 13 + x * y * 3) % 11) < 5;
}

function FakeQr() {
  return (
    <div className="qr" aria-label="QR-код адреса сервера">
      {Array.from({ length: QR_SIZE * QR_SIZE }, (_, i) => {
        const x = i % QR_SIZE;
        const y = Math.floor(i / QR_SIZE);
        return <span key={i} className={qrOn(x, y) ? "on" : ""} />;
      })}
    </div>
  );
}

export function ServerLauncherScreen() {
  return (
    <Screen app className="launcher-screen">
      <div className="launcher">
        <header className="launcher-head">
          <div>
            <div className="kicker">ORION · SERVER CONTROL</div>
            <div className="title title--h1">СЕРВЕР</div>
          </div>
          <div className="launcher-status">
            <i /> СЕРВЕР РАБОТАЕТ
          </div>
        </header>

        <div className="launcher-grid">
          <Panel className="launcher-main">
            <div className="launcher-address-block">
              <div className="label">АДРЕС ДЛЯ КЛИЕНТОВ</div>
              <div className="launcher-address">http://192.168.50.10:8080</div>
              <div className="launcher-address-note">
                Запустите <b>OrionClient.exe</b> на клиентах или откройте адрес
                в браузере. Интернет не нужен.
              </div>
            </div>

            <div className="launcher-main-row">
              <div className="launcher-qr-wrap">
                <FakeQr />
                <div className="label">QR · НАВЕДИТЕ ТЕЛЕФОН</div>
              </div>
              <div className="launcher-actions">
                <Btn variant="primary">Запустить</Btn>
                <Btn>Остановить</Btn>
                <Btn>Перезапустить</Btn>
                <Btn variant="ghost">Пульт</Btn>
                <Btn variant="ghost">Демо</Btn>
                <Btn>Проверить</Btn>
              </div>
            </div>

            <div className="launcher-service-row">
              <div className="launcher-service">
                <span className="label">LLM</span>
                <b className="green">Qwen 3B · OK</b>
              </div>
              <div className="launcher-service">
                <span className="label">TTS</span>
                <b className="green">Piper · OK</b>
              </div>
              <div className="launcher-service">
                <span className="label">ДИСК</span>
                <b>62 ГБ свободно</b>
              </div>
              <div className="launcher-service">
                <span className="label">ВЕРСИЯ</span>
                <b>1.0.0</b>
              </div>
            </div>
          </Panel>

          <div className="launcher-side">
            <Panel className="launcher-card">
              <div className="launcher-card-head">
                <div className="label">ПОДКЛЮЧЕНЫ</div>
                <span className="green">6 / 6</span>
              </div>
              <div className="launcher-clients">
                {["Команда 1", "Команда 2", "Команда 3", "Команда 4", "Команда 5", "Команда 6", "Админ", "Демо"].map(
                  (name, i) => (
                    <div key={name} className="launcher-client">
                      <span className={`launcher-dot${i < 6 ? "" : " launcher-dot--cyan"}`} />
                      <span>{name}</span>
                      <span className="dim">{i < 6 ? "онлайн" : "готов"}</span>
                    </div>
                  ),
                )}
              </div>
            </Panel>

            <Panel className="launcher-card">
              <div className="launcher-card-head">
                <div className="label">ОБСЛУЖИВАНИЕ</div>
                <span className="label">1 КЛИК</span>
              </div>
              <div className="launcher-stack">
                <Btn variant="primary">Резервная копия</Btn>
                <Btn>Восстановить</Btn>
                <Btn>Обновить</Btn>
                <Btn variant="ghost">Диагностика</Btn>
              </div>
              <div className="launcher-backup">
                <span className="label">ПОСЛЕДНИЙ БЭКАП</span>
                <span className="green">сегодня, 18:40</span>
              </div>
            </Panel>
          </div>
        </div>

        <div className="launcher-footer">
          <span>СЕРВЕР · 192.168.50.10 · 2 ч 14 мин</span>
          <span>ЖУРНАЛ · ОТКРЫТЬ ПАПКУ</span>
        </div>
      </div>
    </Screen>
  );
}

const ROLES = [
  "Команда 1",
  "Команда 2",
  "Команда 3",
  "Команда 4",
  "Команда 5",
  "Команда 6",
  "Администратор",
  "Жюри",
  "Демонстратор",
];

export function ClientLauncherScreen() {
  return (
    <Screen app className="launcher-screen launcher-screen--client">
      <div className="client-window">
        <header className="client-head">
          <div>
            <div className="kicker">ORION · CLIENT</div>
            <div className="client-title">КЛИЕНТ</div>
          </div>
          <div className="launcher-status launcher-status--small">
            <i /> НАЙДЕН
          </div>
        </header>

        <div className="client-server">
          <div>
            <div className="label">СЕРВЕР</div>
            <div className="client-address">192.168.50.10:8080</div>
          </div>
          <Btn className="btn--sm">Найти</Btn>
        </div>

        <div className="label">ВЫБЕРИТЕ РОЛЬ</div>
        <div className="role-grid">
          {ROLES.map((role, i) => (
            <button key={role} className={`role-btn${i === 0 ? " role-btn--active" : ""}`}>
              <span className="role-num">{String(i + 1).padStart(2, "0")}</span>
              <span>{role}</span>
            </button>
          ))}
        </div>

        <Btn variant="primary" className="client-open">
          Открыть
        </Btn>

        <div className="client-footer">
          <span>ПРОВЕРИТЬ СВЯЗЬ</span>
          <span>СМЕНИТЬ СЕРВЕР</span>
          <span>v1.0.0</span>
        </div>
      </div>
    </Screen>
  );
}
