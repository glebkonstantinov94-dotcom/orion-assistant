export type Team = {
  id: number;
  name: string;
  captain: string;
  stage: number;
  total: number;
  place: number;
  active: boolean;
};

export const TEAMS: Team[] = [
  { id: 1, name: "ПУЛЬСАР", captain: "Иванов", stage: 18, total: 51, place: 1, active: true },
  { id: 2, name: "КЛИНОК", captain: "Петрова", stage: 16, total: 47, place: 2, active: true },
  { id: 3, name: "ВЕГА", captain: "Соколов", stage: 15, total: 44, place: 3, active: true },
  { id: 4, name: "АРГО", captain: "Смирнова", stage: 9, total: 31, place: 4, active: true },
  { id: 5, name: "СИРИУС", captain: "Кузнецов", stage: 8, total: 24, place: 5, active: false },
  { id: 6, name: "ОРИОН", captain: "Волков", stage: 7, total: 19, place: 6, active: false },
];

export const CURRENT_TEAM = TEAMS[0];

export const TASK = {
  stage: 2,
  index: 10,
  total: 15,
  title: "Где логика?",
  kicker: "КАРТОЧКА 10 · ИЗ 15",
  scene: "РУКА-«КОПЬЁ»",
  question:
    "Манжета на плече вызывает спазм кисти. Что за процесс, почему низкий кальций даёт спазм и как называется приём?",
  hint: "Сначала назовите процесс, затем механизм. Ответ — 2–4 предложения.",
  maxPoints: 4,
  timer: "01:00",
};

export const CHAT = [
  {
    role: "user" as const,
    text: "Сколько времени даётся на карточку второго этапа?",
  },
  {
    role: "assistant" as const,
    text: "На просмотр — 20 секунд, на обсуждение — 60 секунд. Отвечает один экипаж по жеребьёвке, остальные могут дополнять.",
    citations: ["rules:stage2:time"],
  },
  {
    role: "user" as const,
    text: "А какой здесь правильный ответ?",
  },
  {
    role: "assistant" as const,
    text: "Я не выдаю ответы на задания. Этот вопрос — к экспертной комиссии.",
    citations: [],
    refusal: true,
  },
  {
    role: "user" as const,
    text: "Что такое перехват?",
  },
  {
    role: "assistant" as const,
    text: "Если команда не справилась, следующая может ответить вместо неё: 30 секунд и 1 балл за место ошибки. Точную формулировку решает жюри.",
    citations: ["rules:stage1:intercept"],
  },
];

export const REVIEW_QUEUE = [
  {
    id: "ev-1042",
    team: "ПУЛЬСАР",
    task: "Карточка 10 · Рука-«копьё»",
    answer:
      "Это гипокальциемическая тетания. Низкий ионизированный кальций повышает возбудимость нервно-мышечных волокон, поэтому манжета провоцирует карпопедальный спазм. Приём — симптом Труссо.",
    suggested: 4,
    max: 4,
    confidence: 0.86,
    rationale: "Назван процесс, механизм и приём. Все пункты рубрики закрыты.",
    missing: [],
    status: "suggested" as const,
  },
  {
    id: "ev-1043",
    team: "КЛИНОК",
    task: "Карточка 10 · Рука-«копьё»",
    answer:
      "Спазм из-за кальция. Называется симптом Труссо. Кальций влияет на мышцы.",
    suggested: 2,
    max: 4,
    confidence: 0.71,
    rationale: "Приём назван, но патогенез не раскрыт.",
    missing: ["механизм", "ионизированный кальций"],
    status: "needs-jury" as const,
  },
  {
    id: "ev-1044",
    team: "ВЕГА",
    task: "Карточка 10 · Рука-«копьё»",
    answer:
      "Это тетания из-за низкого кальция. Манжета пережимает нерв, поэтому кисть сводит.",
    suggested: 1,
    max: 4,
    confidence: 0.48,
    rationale: "Есть процесс, но механизм указан неверно.",
    missing: ["ионизированный кальций", "симптом Труссо"],
    status: "needs-jury" as const,
  },
];

export const NARRATION = [
  { id: "n1", text: "Этап второй. «Где логика?». Время пошло.", status: "done" },
  { id: "n2", text: "Экипаж «Пульсар» набирает 18 баллов и выходит вперёд.", status: "playing" },
  { id: "n3", text: "Новый лидер — «Пульсар», отрыв 4 балла.", status: "queued" },
];
