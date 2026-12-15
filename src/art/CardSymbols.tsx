import type { CardKind, Color } from '../game/types';

type SymbolProps = {
  kind: CardKind;
  color?: Color | null;
  className?: string;
};

const WILD_COLORS = ['#E94B4B', '#F4C542', '#45A85C', '#3D8DE0'];

export function CardSymbol({ kind, color, className }: SymbolProps) {
  const common = {
    viewBox: '0 0 100 100',
    className,
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    'aria-hidden': true,
    focusable: 'false' as const,
  };

  if (kind === 'reverse') {
    return (
      <svg {...common}>
        <path
          d="M28 37c7-13 24-18 37-10 8 5 13 13 14 22"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path d="M78 31l7 21-21 4z" fill="currentColor" />
        <path
          d="M72 63c-7 13-24 18-37 10-8-5-13-13-14-22"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path d="M22 69l-7-21 21-4z" fill="currentColor" />
        <circle cx="50" cy="50" r="7" fill="currentColor" opacity="0.9" />
      </svg>
    );
  }

  if (kind === 'skip') {
    return (
      <svg {...common}>
        <circle cx="50" cy="50" r="27" stroke="currentColor" strokeWidth="8" />
        <path
          d="M32 32l36 36"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M50 15l3.5 7.5 8 .9-6 5.6 1.7 7.9L50 33l-7.2 3.9 1.7-7.9-6-5.6 8-.9z"
          fill="currentColor"
          opacity="0.9"
        />
      </svg>
    );
  }

  if (kind === 'skipAll') {
    return (
      <svg {...common}>
        <circle cx="38" cy="55" r="21" stroke="currentColor" strokeWidth="7" />
        <circle cx="62" cy="55" r="21" stroke="currentColor" strokeWidth="7" opacity="0.55" />
        <path
          d="M23 40l30 30M47 40l30 30"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (kind === 'draw1' || kind === 'draw5') {
    const count = kind === 'draw1' ? 1 : 5;
    return (
      <svg {...common}>
        <rect
          x="26"
          y="22"
          width="34"
          height="48"
          rx="7"
          stroke="currentColor"
          strokeWidth="6"
          opacity="0.45"
          transform="rotate(-12 43 46)"
        />
        <rect
          x="39"
          y="28"
          width="34"
          height="48"
          rx="7"
          fill="currentColor"
          opacity="0.18"
          transform="rotate(7 56 52)"
        />
        <rect
          x="42"
          y="30"
          width="34"
          height="48"
          rx="7"
          stroke="currentColor"
          strokeWidth="6"
          transform="rotate(7 59 54)"
        />
        <text
          x="59"
          y="66"
          fill="currentColor"
          fontFamily="Baloo 2, Nunito, sans-serif"
          fontWeight="800"
          fontSize="32"
          textAnchor="middle"
          transform="rotate(7 59 54)"
        >
          +{count}
        </text>
      </svg>
    );
  }

  if (kind === 'wild' || kind === 'wild2') {
    return (
      <svg {...common}>
        <g transform="translate(50 48)">
          {WILD_COLORS.map((hex, index) => (
            <path
              key={hex}
              d="M0 0C-4-22 12-34 25-25 35-18 32-5 0 0z"
              fill={hex}
              transform={`rotate(${index * 90})`}
              opacity="0.95"
            />
          ))}
          <circle r="7" fill="#FFF9E8" />
          <circle r="3.5" fill="#3B2A1A" opacity="0.35" />
        </g>
        {kind === 'wild2' && (
          <g>
            <rect
              x="27"
              y="69"
              width="46"
              height="20"
              rx="10"
              fill="currentColor"
            />
            <text
              x="50"
              y="84.5"
              fill="#3B2A1A"
              fontFamily="Baloo 2, Nunito, sans-serif"
              fontWeight="800"
              fontSize="15"
              textAnchor="middle"
            >
              +2
            </text>
          </g>
        )}
      </svg>
    );
  }

  if (kind === 'wildColor') {
    return (
      <svg {...common}>
        <path
          d="M50 15c22 0 35 13 35 29 0 12-9 17-18 18-6 1-8 5-4 10 5 7-1 14-12 14-20 0-36-15-36-35S28 15 50 15z"
          fill="currentColor"
        />
        {WILD_COLORS.map((hex, index) => (
          <circle
            key={hex}
            cx={38 + (index % 2) * 22}
            cy={38 + Math.floor(index / 2) * 20}
            r="7"
            fill={hex}
          />
        ))}
        <text
          x="50"
          y="78"
          fill="currentColor"
          fontFamily="Baloo 2, Nunito, sans-serif"
          fontWeight="800"
          fontSize="18"
          textAnchor="middle"
        >
          +3
        </text>
      </svg>
    );
  }

  if (kind === 'flip') {
    return (
      <svg {...common}>
        <circle cx="50" cy="50" r="28" fill="currentColor" opacity="0.35" />
        <path
          d="M50 22a28 28 0 0 1 0 56z"
          fill="currentColor"
          opacity="0.95"
        />
        <circle cx="50" cy="50" r="28" stroke="currentColor" strokeWidth="5" />
        <path
          d="M22 50a28 28 0 0 1 9-20M78 50a28 28 0 0 1-9 20"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0"
        />
        <path
          d="M21 34l-2 12 12-2M79 66l2-12-12 2"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M28 33c4-5 9-8 15-10M72 67c-4 5-9 8-15 10"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return null;
}

export function CardCornerGlyph({ kind, value }: { kind: CardKind; value?: number | null }) {
  if (kind === 'number') return <span>{value}</span>;
  if (kind === 'draw1') return <span>+1</span>;
  if (kind === 'draw5') return <span>+5</span>;
  if (kind === 'wild2') return <span>+2</span>;
  if (kind === 'wildColor') return <span>+3</span>;
  return <CardSymbol kind={kind} className="card-corner-icon" />;
}
