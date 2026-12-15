import type { ReactNode } from 'react';

export function TimerRing({
  seconds,
  total = 30,
  active = false,
  quick = false,
  size = 64,
  children,
  label,
}: {
  seconds: number;
  total?: number;
  active?: boolean;
  quick?: boolean;
  size?: number;
  children?: ReactNode;
  label?: string;
}) {
  const safeTotal = Math.max(1, total);
  const ratio = Math.max(0, Math.min(1, seconds / safeTotal));
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const danger = active && seconds <= 8;
  const stroke = danger ? '#FF6B6B' : quick ? '#E9A23B' : active ? '#45A85C' : 'rgba(255,248,231,.45)';

  return (
    <div
      className={`timer-ring ${active ? 'is-active' : ''} ${danger ? 'is-danger' : ''} ${
        quick ? 'is-quick' : ''
      }`}
      style={{ width: size, height: size }}
      role="timer"
      aria-label={label || (active ? `${seconds} seconds left` : 'Waiting for the turn')}
    >
      <svg className="timer-ring__svg" viewBox="0 0 100 100" aria-hidden focusable="false">
        <circle cx="50" cy="50" r={radius} className="timer-ring__track" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          className="timer-ring__value"
          stroke={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
        />
      </svg>
      <div className="timer-ring__content">{children}</div>
      {active && (
        <span className={`timer-ring__seconds ${danger ? 'is-danger' : ''}`} aria-hidden>
          {seconds}
        </span>
      )}
    </div>
  );
}
