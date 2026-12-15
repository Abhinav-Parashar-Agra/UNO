import { Cards, FastForward, Lightning } from '@phosphor-icons/react';

export function ActionBar({
  canPass,
  canDraw,
  isYourTurn,
  quick,
  forced,
  hint,
  onPass,
  onDraw,
}: {
  canPass: boolean;
  canDraw: boolean;
  isYourTurn: boolean;
  quick: boolean;
  forced: boolean;
  hint?: string | null;
  onPass: () => void;
  onDraw: () => void;
}) {
  return (
    <div className="action-bar" aria-label="Turn actions">
      {quick ? (
        <span className="quick-strike-chip">
          <Lightning size={14} weight="fill" aria-hidden />
          Quick Strike · 5s
        </span>
      ) : (
        hint && <span className="action-hint">{hint}</span>
      )}
      <button
        type="button"
        className="btn btn--white action-btn action-btn--draw"
        onClick={onDraw}
        disabled={!isYourTurn || !canDraw}
        aria-label={forced ? 'Play the card you drew' : 'Draw a card'}
      >
        <Cards size={20} weight="fill" aria-hidden />
        <span>{forced ? 'Play drawn' : 'Draw'}</span>
      </button>
      <button
        type="button"
        className="btn btn--coral action-btn action-btn--pass"
        onClick={onPass}
        disabled={!isYourTurn || !canPass}
      >
        <FastForward size={20} weight="fill" aria-hidden />
        Pass
      </button>
    </div>
  );
}
