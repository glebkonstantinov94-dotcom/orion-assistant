import { useEffect, useState } from "react";
import {
  CardScreen,
  CaseScreen,
  FinalScreen,
  OddOneOutScreen,
  OpeningScreen,
  RevealScreen,
  ScoreboardScreen,
  SeaBattleScreen,
} from "./components/DemoScreens";
import {
  AssistantChatScreen,
  LoginScreen,
  TeamResultScreen,
  TeamTaskScreen,
  TeamWaitingScreen,
} from "./components/TeamScreens";
import { AdminDashboardScreen, JuryQueueScreen } from "./components/AdminScreens";
import { ClientLauncherScreen, ServerLauncherScreen } from "./components/LauncherScreens";

type ScreenId =
  | "opening"
  | "case"
  | "reveal"
  | "card"
  | "odd"
  | "sea"
  | "final"
  | "scoreboard"
  | "login"
  | "waiting"
  | "task"
  | "result"
  | "assistant"
  | "admin"
  | "jury"
  | "server-launcher"
  | "client-launcher";

const GROUPS: { title: string; items: { id: ScreenId; label: string }[] }[] = [
  {
    title: "Демо · экран зала",
    items: [
      { id: "opening", label: "01 · Открытие" },
      { id: "case", label: "02 · Дело" },
      { id: "reveal", label: "03 · Раскрытие" },
      { id: "card", label: "04 · Карточка" },
      { id: "odd", label: "05 · Пятый лишний" },
      { id: "sea", label: "06 · Морской бой" },
      { id: "final", label: "07 · Финал" },
      { id: "scoreboard", label: "08 · Табло" },
    ],
  },
  {
    title: "Команда",
    items: [
      { id: "login", label: "Вход" },
      { id: "waiting", label: "Ожидание этапа" },
      { id: "task", label: "Задание и ответ" },
      { id: "result", label: "Результат" },
      { id: "assistant", label: "Помощник" },
    ],
  },
  {
    title: "Пульт",
    items: [
      { id: "admin", label: "Администратор" },
      { id: "jury", label: "Жюри" },
    ],
  },
  {
    title: "Запуск",
    items: [
      { id: "server-launcher", label: "Сервер · OrionServer.exe" },
      { id: "client-launcher", label: "Клиент · OrionClient.exe" },
    ],
  },
];

const LABELS: Record<ScreenId, string> = {
  opening: "01 · Открытие",
  case: "02 · Дело",
  reveal: "03 · Раскрытие",
  card: "04 · Карточка",
  odd: "05 · Пятый лишний",
  sea: "06 · Морской бой",
  final: "07 · Финал",
  scoreboard: "08 · Табло",
  login: "Вход команды",
  waiting: "Ожидание этапа",
  task: "Задание и ответ",
  result: "Результат карточки",
  assistant: "Помощник",
  admin: "Пульт администратора",
  jury: "Панель жюри",
  "server-launcher": "Сервер · готовый запуск",
  "client-launcher": "Клиент · готовый запуск",
};

function renderScreen(id: ScreenId) {
  switch (id) {
    case "opening":
      return <OpeningScreen />;
    case "case":
      return <CaseScreen />;
    case "reveal":
      return <RevealScreen />;
    case "card":
      return <CardScreen />;
    case "odd":
      return <OddOneOutScreen />;
    case "sea":
      return <SeaBattleScreen />;
    case "final":
      return <FinalScreen />;
    case "scoreboard":
      return <ScoreboardScreen />;
    case "login":
      return <LoginScreen />;
    case "waiting":
      return <TeamWaitingScreen />;
    case "task":
      return <TeamTaskScreen />;
    case "result":
      return <TeamResultScreen />;
    case "assistant":
      return <AssistantChatScreen />;
    case "admin":
      return <AdminDashboardScreen />;
    case "jury":
      return <JuryQueueScreen />;
    case "server-launcher":
      return <ServerLauncherScreen />;
    case "client-launcher":
      return <ClientLauncherScreen />;
  }
}

function fromHash(): ScreenId {
  const id = window.location.hash.replace(/^#/, "");
  return id in LABELS ? (id as ScreenId) : "opening";
}

export default function App() {
  const [active, setActive] = useState<ScreenId>(() => fromHash());
  const [scale, setScale] = useState(0.6);

  useEffect(() => {
    const onHash = () => setActive(fromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const select = (id: ScreenId) => {
    setActive(id);
    window.location.hash = id;
  };

  useEffect(() => {
    const update = () => {
      const byWidth = (window.innerWidth - 360) / 1600;
      const byHeight = (window.innerHeight - 130) / 900;
      setScale(Math.max(0.35, Math.min(1, byWidth, byHeight)));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <div className="showcase">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-title">ОРИОН · HUD</div>
          <div className="sidebar-sub">
            Дизайн клиентской части. 1600×900, тёмный космос,
            крупный шрифт. Reference: «Дизайн_v2».
          </div>
        </div>
        {GROUPS.map((g) => (
          <div className="nav-group" key={g.title}>
            <div className="nav-label">{g.title}</div>
            {g.items.map((item) => (
              <button
                key={item.id}
                className={`nav-item${active === item.id ? " nav-item--active" : ""}`}
                onClick={() => select(item.id)}
              >
                <span className="nav-dot" />
                {item.label}
              </button>
            ))}
          </div>
        ))}
        <div className="sidebar-footer">
          17 экранов · 8 из «Дизайн_v2» · 9 новых
          <br />
          Токены: web/src/styles/tokens.css
        </div>
      </aside>

      <main className="preview-area">
        <div className="preview-bar">
          <div className="preview-name">{LABELS[active]}</div>
          <div className="preview-note">
            1600×900 · ORION HUD · масштаб {Math.round(scale * 100)}%
          </div>
        </div>
        <div className="preview-shell" style={{ width: 1600 * scale, height: 900 * scale }}>
          <div className="preview-frame" style={{ transform: `scale(${scale})` }}>
            {renderScreen(active)}
          </div>
        </div>
      </main>
    </div>
  );
}
