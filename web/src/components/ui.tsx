import type { CSSProperties, ReactNode } from "react";

const STARS = Array.from({ length: 80 }, (_, i) => ({
  left: (i * 197 + 37) % 1600,
  top: (i * 131 + 53) % 900,
  size: i % 13 === 0 ? 3 : i % 5 === 0 ? 2 : 1,
  opacity: [0.18, 0.25, 0.3, 0.4, 0.55, 0.7, 0.9][i % 7],
}));

export function StarField() {
  return (
    <>
      {STARS.map((s, i) => (
        <span
          key={i}
          className={`star${s.size === 3 ? " big" : ""}`}
          style={{ left: s.left, top: s.top, width: s.size, height: s.size, opacity: s.opacity }}
        />
      ))}
    </>
  );
}

export function Screen({
  children,
  className = "",
  app = false,
}: {
  children: ReactNode;
  className?: string;
  app?: boolean;
}) {
  return (
    <div className={`screen${app ? " screen--app" : ""} ${className}`}>
      {!app && <div className="bg" />}
      {!app && <div className="grid" />}
      {!app && <StarField />}
      {children}
    </div>
  );
}

export function TopBar({
  kicker,
  title,
  subtitle,
  timer,
  timerLabel,
  total,
  current,
  right,
  danger = true,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
  timer?: string;
  timerLabel?: string;
  total?: number;
  current?: number;
  right?: ReactNode;
  danger?: boolean;
}) {
  return (
    <div className="top">
      <div>
        <div className="kicker">{kicker}</div>
        <div className="title">{title}</div>
        {subtitle && <div className="subtitle">{subtitle}</div>}
        {total !== undefined && current !== undefined && <Progress total={total} current={current} />}
      </div>
      <div className="top-right">
        {right}
        {timer && (
          <div className="timerbox">
            <div className={`timer${danger && timer.startsWith("00:0") ? " timer--danger" : ""}`}>{timer}</div>
            {timerLabel && <div className="timer-label">{timerLabel}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

export function Progress({ total, current }: { total: number; current: number }) {
  return (
    <div className="progress">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < current - 1 ? "done" : i === current - 1 ? "current" : ""} />
      ))}
    </div>
  );
}

export function Panel({
  children,
  className = "",
  style,
  flat = false,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  flat?: boolean;
}) {
  return (
    <div className={`panel${flat ? " panel--flat" : ""} ${className}`} style={style}>
      {children}
    </div>
  );
}

export function Btn({
  children,
  variant = "",
  className = "",
  onClick,
  disabled,
}: {
  children: ReactNode;
  variant?: "primary" | "ghost" | "danger" | "";
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button className={`btn ${variant} ${className}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Chip({
  n,
  name,
  score,
  active,
  elim,
}: {
  n: number;
  name: string;
  score?: number;
  active?: boolean;
  elim?: boolean;
}) {
  return (
    <div className={`chip${active ? " chip--active" : ""}${elim ? " chip--elim" : ""}`}>
      <span className="n">{String(n).padStart(2, "0")}</span>
      <span className="t">{name}</span>
      {score !== undefined && <span className="s">{score}</span>}
    </div>
  );
}

export function Orbit() {
  return (
    <div className="orbit">
      <div className="orbit-ring orbit-ring--1" />
      <div className="orbit-ring orbit-ring--2" />
      <div className="orbit-ring orbit-ring--3" />
      <div className="orbit-core" />
      <div className="orbit-label">ORION</div>
    </div>
  );
}

export function Board({ label, active }: { label: string; active?: boolean }) {
  const hits = new Set([3, 7, 12, 19]);
  const miss = new Set([5, 9, 17]);
  const away = new Set([1, 14]);
  return (
    <div className={`board${active ? " board--active" : ""}`}>
      <div className="board-head">
        <span className="label">{label}</span>
        <span className="board-score">14</span>
      </div>
      <div className="board-grid">
        {Array.from({ length: 25 }, (_, i) => (
          <div
            key={i}
            className={`cell${hits.has(i) ? " hit" : ""}${miss.has(i) ? " miss" : ""}${away.has(i) ? " away" : ""}`}
          />
        ))}
      </div>
    </div>
  );
}
