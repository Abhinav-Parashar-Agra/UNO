import type { ReactNode } from 'react';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`logo ${compact ? 'logo--compact' : ''}`} role="img" aria-label="WILD FLIP">
      <span className="logo__rays" aria-hidden />
      <span className="logo__wild" aria-hidden>
        {'WILD'.split('').map((letter, index) => (
          <span key={`${letter}-${index}`} style={{ ['--i' as string]: index }}>
            {letter}
          </span>
        ))}
      </span>
      <span className="logo__flip" aria-hidden>
        {'FLIP'.split('').map((letter, index) => (
          <span key={`${letter}-${index}`} style={{ ['--i' as string]: index }}>
            {letter}
          </span>
        ))}
      </span>
      {!compact && <span className="logo__tag">Animal card duel</span>}
    </div>
  );
}

export function BrandMark({ children }: { children?: ReactNode }) {
  return (
    <span className="brand-mark">
      <svg viewBox="0 0 32 32" aria-hidden focusable="false">
        <rect x="4" y="4" width="18" height="24" rx="5" fill="#FFC83D" transform="rotate(-8 13 16)" />
        <rect x="10" y="5" width="18" height="24" rx="5" fill="#FF6B6B" transform="rotate(8 19 17)" />
        <circle cx="19" cy="16" r="6" fill="#FFF8E7" />
        <circle cx="19" cy="16" r="2.5" fill="#3B2A1A" />
      </svg>
      {children}
    </span>
  );
}
