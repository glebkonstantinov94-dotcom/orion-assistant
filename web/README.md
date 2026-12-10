# Орион · клиент (design showcase)

Витрина клиентской части: 8 демо-экранов из «Дизайн_v2» + 9 новых экранов
команды, администратора, жюри и готовых программ запуска. Всё на токенах
ORION HUD, 1600×900.

## Запуск

```bash
cd web
npm install
npm run dev
```

Открыть `http://localhost:5173`.

Сборка:

```bash
npm run build
npm run preview
```

## Что внутри

```
web/
├── src/
│   ├── App.tsx                 — витрина и навигация по экранам
│   ├── components/
│   │   ├── ui.tsx              — Screen, TopBar, Panel, Btn, Chip…
│   │   ├── DemoScreens.tsx     — 8 экранов зала
│   │   ├── TeamScreens.tsx     — вход, ожидание, задание, результат, чат
│   │   ├── AdminScreens.tsx    — пульт админа и очередь жюри
│   │   └── LauncherScreens.tsx — OrionServer.exe и OrionClient.exe
│   ├── data/mock.ts            — демо-данные
│   └── styles/
│       ├── fonts.css           — локальные Montserrat / Noto Sans / Mono
│       ├── tokens.css          — токены ORION HUD
│       ├── design-system.css   — база: экран, панели, кнопки, чипы
│       └── app.css             — раскладки экранов
└── public/fonts/               — шрифты для офлайн-работы
```

## Источник дизайна

`../design/reference/` — снимок «Дизайн_v2».
Подробности — `../docs/04-client-design.md`.

## Границы

Это дизайн-витрина, а не рабочее приложение. Данные — заглушки,
API/WS ещё не подключены. Витрина нужна для review экранов и токенов.
