import { ArrowDown, Cards, Scales, Shield } from '@phosphor-icons/react';
import { COLOR_INFO } from '../game/constants';
import { faceName, secondsLeft } from '../game/display';
import type { CardView, PendingPenalty, Side } from '../game/types';
import { Card } from './Card';
import { Modal } from './Modal';

export function PenaltySheet({
  pending,
  side,
  hand,
  now,
  onStack,
  onDraw,
  onAbsorb,
  onChallenge,
}: {
  pending: PendingPenalty;
  side: Side;
  hand: CardView[];
  now: number;
  onStack: (card: CardView) => void;
  onDraw: () => void;
  onAbsorb: () => void;
  onChallenge: () => void;
}) {
  const stackable = hand.filter((card) => pending.stackableIds.includes(card.id));
  const seconds = secondsLeft(pending.deadline, now);
  const challengeColor = pending.challengePreviousColor
    ? COLOR_INFO[pending.challengePreviousColor].name
    : null;

  return (
    <Modal
      open
      title={`Incoming +${pending.total}`}
      eyebrow="Penalty stack"
      icon={<ArrowDown size={24} weight="bold" aria-hidden />}
      size="md"
      dismissible={false}
      className="penalty-sheet"
    >
      <div className="penalty-head">
        <div className="penalty-head__copy">
          <p>
            The stack is live. Add another draw card to pass it on, or take the whole
            thing.
          </p>
          <div className="penalty-timer">
            <span className={`penalty-timer__value ${seconds <= 5 ? 'is-danger' : ''}`}>
              {seconds}s
            </span>
            <span>before it auto-draws</span>
          </div>
        </div>
        <div className="penalty-total" aria-label={`${pending.total} cards incoming`}>
          <span>+{pending.total}</span>
          <small>cards</small>
        </div>
      </div>

      <div className="penalty-chain" aria-label="Penalty chain">
        {pending.chain.map((entry, index) => (
          <div className="penalty-chain__item" key={`${entry.playerId}-${index}`}>
            <Card face={entry.face} side={side} size="xs" />
            <span className="penalty-chain__value">+{entry.value}</span>
            <span className="penalty-chain__who">{faceName(entry.face)}</span>
          </div>
        ))}
      </div>

      <div className="penalty-actions">
        <button type="button" className="btn btn--primary btn--wide" onClick={onDraw}>
          <Cards size={20} weight="fill" aria-hidden />
          Draw {pending.total} card{pending.total === 1 ? '' : 's'}
        </button>
        {pending.canAbsorb && (
          <button type="button" className="btn btn--leaf btn--wide" onClick={onAbsorb}>
            <Shield size={20} weight="fill" aria-hidden />
            Camel absorb +{pending.total}
            <span className="btn__note">skips your turn</span>
          </button>
        )}
      </div>

      <div className="penalty-stack">
        <div className="penalty-stack__head">
          <h3>Stack a draw card</h3>
          <span>
            {stackable.length
              ? `${stackable.length} available`
              : 'No matching draw cards in hand'}
          </span>
        </div>
        {stackable.length > 0 ? (
          <div className="penalty-stack__cards">
            {stackable.map((card) => (
              <Card
                key={card.id}
                face={card.face}
                side={side}
                size="sm"
                playable
                onClick={() => onStack(card)}
                label={`Stack ${faceName(card.face)}`}
              />
            ))}
          </div>
        ) : (
          <p className="penalty-stack__empty">
            Take the cards or use a power response. You cannot pass an empty stack.
          </p>
        )}
      </div>

      {pending.challengeAvailable && (
        <button type="button" className="challenge-link" onClick={onChallenge}>
          <Scales size={18} weight="fill" aria-hidden />
          <span>
            Challenge the Wild Draw Two
            <small>
              {challengeColor
                ? `They may have held ${challengeColor}. Win: they draw 4. Lose: you draw ${
                    pending.total + 2
                  }.`
                : `Win: they draw 4. Lose: you draw ${pending.total + 2}.`}
            </small>
          </span>
        </button>
      )}
    </Modal>
  );
}
