import type { CSSProperties, ReactNode } from 'react';
import { KIND_LABEL } from '../game/constants';
import type { CardFace, Side } from '../game/types';
import { CardCornerGlyph, CardSymbol } from '../art/CardSymbols';

type CardProps = {
  face: CardFace;
  side: Side;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  selected?: boolean;
  playable?: boolean;
  dimmed?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  label?: string;
  style?: CSSProperties;
  tabIndex?: number;
};

export function Card({
  face,
  side,
  size = 'md',
  className = '',
  selected = false,
  playable = false,
  dimmed = false,
  disabled = false,
  onClick,
  label,
  style,
  tabIndex,
}: CardProps) {
  const classes = [
    'card',
    `card--${size}`,
    selected ? 'is-selected' : '',
    playable ? 'is-playable' : '',
    dimmed ? 'is-dimmed' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = <CardFaceArt face={face} side={side} />;
  const aria = label || describeFace(face);

  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        onClick={onClick}
        aria-label={aria}
        aria-pressed={selected || undefined}
        aria-disabled={disabled || undefined}
        disabled={disabled}
        style={style}
        tabIndex={tabIndex}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={classes} style={style} role="img" aria-label={aria}>
      {content}
    </div>
  );
}

export function CardFaceArt({ face, side }: { face: CardFace; side: Side }) {
  const wild = !face.color;
  const isNumber = face.kind === 'number';
  return (
    <div
      className={[
        'card-face',
        face.color ? `color-${face.color}` : 'color-wild',
        `kind-${face.kind}`,
        `side-${side}`,
      ].join(' ')}
    >
      <span className="card-face__grain" aria-hidden />
      <span className="card-face__corner card-face__corner--tl" aria-hidden>
        <CardCornerGlyph kind={face.kind} value={face.value} />
      </span>
      <span className="card-face__center" aria-hidden>
        {isNumber ? (
          <span className="card-face__number">{face.value}</span>
        ) : (
          <CardSymbol
            kind={face.kind}
            color={face.color}
            className="card-face__symbol"
          />
        )}
      </span>
      {!isNumber && (
        <span className="card-face__name" aria-hidden>
          {KIND_LABEL[face.kind] || face.label}
        </span>
      )}
      <span className="card-face__corner card-face__corner--br" aria-hidden>
        <CardCornerGlyph kind={face.kind} value={face.value} />
      </span>
      <span className="card-face__double" aria-hidden title="Double-sided card">
        <span />
        <span />
      </span>
      {wild && <span className="card-face__wild-ribbon" aria-hidden />}
    </div>
  );
}

export function CardBack({
  side,
  size = 'md',
  className = '',
  style,
  children,
}: {
  side: Side;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div
      className={`card card--${size} card--back ${className}`.trim()}
      style={style}
      aria-hidden="true"
    >
      <div className={`card-back side-${side}`}>
        <span className="card-back__sunburst" />
        <span className="card-back__frame">
          <BackPaw side={side} />
        </span>
        <span className="card-back__dots" />
        {children}
      </div>
    </div>
  );
}

function BackPaw({ side }: { side: Side }) {
  return (
    <svg viewBox="0 0 100 100" className="card-back__paw" aria-hidden focusable="false">
      <g fill="currentColor">
        <ellipse cx="50" cy="62" rx="19" ry="15" />
        <ellipse cx="28" cy="42" rx="8" ry="10" transform="rotate(-22 28 42)" />
        <ellipse cx="72" cy="42" rx="8" ry="10" transform="rotate(22 72 42)" />
        <ellipse cx="39" cy="30" rx="7" ry="9" transform="rotate(-8 39 30)" />
        <ellipse cx="61" cy="30" rx="7" ry="9" transform="rotate(8 61 30)" />
      </g>
      {side === 'light' ? (
        <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M50 15v9M78 23l-6 7M22 23l6 7" opacity="0.7" />
        </g>
      ) : (
        <g fill="currentColor" opacity="0.8">
          <path d="M50 12l2.5 5.5 6 .7-4.5 4.2 1.3 6-5.3-2.9-5.3 2.9 1.3-6-4.5-4.2 6-.7z" />
        </g>
      )}
    </svg>
  );
}

export function describeFace(face: CardFace): string {
  if (face.kind === 'number') {
    return `${capitalize(face.color || 'wild')} ${face.value}`;
  }
  const label = KIND_LABEL[face.kind] || face.label || face.kind;
  return face.color ? `${capitalize(face.color)} ${label}` : label;
}

function capitalize(text: string) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}
