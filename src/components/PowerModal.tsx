import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Hand,
  Lightning,
  PawPrint,
  Shield,
  Sparkle,
} from '@phosphor-icons/react';
import { ANIMAL_INFO, POWER_DETAILS } from '../game/constants';
import { faceName, secondsLeft } from '../game/display';
import { AnimalAvatar } from '../art/AnimalAvatar';
import type {
  CardView,
  GameState,
  PendingPower,
  PowerActions,
  PowerView,
  Side,
} from '../game/types';
import { Card } from './Card';
import { Modal } from './Modal';

type PowerKind = 'giraffe' | 'venom' | 'quick' | 'release' | 'raccoon';

export function PowerModal({
  open,
  onClose,
  power,
  actions,
  turn,
  pending,
  hand,
  side,
  now,
  onActivate,
  onResolveGiraffe,
  onResolveRaccoon,
}: {
  open: boolean;
  onClose: () => void;
  power: PowerView;
  actions: PowerActions;
  turn: GameState['turn'];
  pending: PendingPower | null;
  hand: CardView[];
  side: Side;
  now: number;
  onActivate: (power: PowerKind) => void;
  onResolveGiraffe: (cardId?: string | null) => void;
  onResolveRaccoon: (
    mode: 'returnBoth' | 'keepOne' | 'keepBoth',
    payload?: { returnStolenId?: string; ownCardIds?: string[] },
  ) => void;
}) {
  const info = ANIMAL_INFO[power.animal];
  const pendingYours = Boolean(pending?.isYours);
  const [returnStolenId, setReturnStolenId] = useState<string | null>(null);
  const [ownIds, setOwnIds] = useState<string[]>([]);

  const pendingKey = pending ? `${pending.type}-${pending.stage}-${pending.use}-${pending.deadline}` : '';
  useEffect(() => {
    setReturnStolenId(null);
    setOwnIds([]);
  }, [pendingKey]);

  const blocked = useMemo(() => blockReason(power, actions, turn), [power, actions, turn]);
  const stolen = pending?.type === 'raccoon' ? pending.stolen || [] : [];
  const ownLimit = 2;

  const toggleOwn = (id: string) => {
    setOwnIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= ownLimit) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={pendingYours ? `${info.name} power` : info.power}
      eyebrow={pendingYours ? 'Resolve your power' : `${info.name} · Animal power`}
      icon={
        pending?.type === 'giraffe' ? (
          <Eye size={24} weight="fill" aria-hidden />
        ) : pending?.type === 'raccoon' ? (
          <Hand size={24} weight="fill" aria-hidden />
        ) : (
          <PawPrint size={24} weight="fill" aria-hidden />
        )
      }
      size="md"
      dismissible={!pendingYours}
      className="power-modal"
    >
      <div className="power-modal__head">
        <div
          className="power-modal__avatar"
          style={{
            ['--power-accent' as string]: info.accent,
            ['--power-soft' as string]: info.soft,
          }}
        >
          <AnimalAvatar animal={power.animal} mood={pendingYours ? 'focused' : 'idle'} />
        </div>
        <div className="power-modal__head-copy">
          <p>{info.short}</p>
          <div className="power-modal__chips">
            <span className="power-chip">
              <PawPrint size={14} weight="fill" aria-hidden />
              {power.charges}/{power.maxCharges} charges
            </span>
            {power.disabled && <span className="power-chip is-danger">Venom-locked</span>}
            {power.animal === 'camel' && (
              <span className="power-chip">
                Stored <strong>{power.stored}</strong>
              </span>
            )}
            {power.animal === 'raccoon' && (
              <span className="power-chip">
                Use <strong>{Math.min(power.uses + 1, 2)}</strong> of 2
              </span>
            )}
          </div>
        </div>
      </div>

      {!pendingYours && (
        <>
          <ul className="power-modal__rules">
            {POWER_DETAILS[power.animal].map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>

          {power.animal === 'giraffe' && (
            <button
              type="button"
              className="btn btn--primary btn--wide"
              disabled={!actions.giraffe}
              onClick={() => onActivate('giraffe')}
            >
              <Eye size={20} weight="fill" aria-hidden />
              {power.nextGiraffe === 'inspect' ? 'Inspect rival hand' : 'Peek & Snatch'}
            </button>
          )}

          {power.animal === 'snake' && (
            <div className="power-choice-grid">
              <button
                type="button"
                className="power-choice"
                disabled={!actions.snakeVenom}
                onClick={() => onActivate('venom')}
              >
                <span className="power-choice__icon">
                  <Sparkle size={24} weight="fill" aria-hidden />
                </span>
                <strong>Venom Bite</strong>
                <small>
                  {power.venomUsed
                    ? 'Already used'
                    : '50/50: disable their power or burn a charge'}
                </small>
                <span className="power-choice__state">
                  {power.venomUsed ? 'Spent' : 'Ready'}
                </span>
              </button>
              <button
                type="button"
                className="power-choice"
                disabled={!actions.snakeQuick}
                onClick={() => onActivate('quick')}
              >
                <span className="power-choice__icon">
                  <Lightning size={24} weight="fill" aria-hidden />
                </span>
                <strong>Quick Strike</strong>
                <small>Their next turn is only 5 seconds</small>
                <span className="power-choice__state">
                  {power.quickUsed ? 'Spent' : 'Ready'}
                </span>
              </button>
            </div>
          )}

          {power.animal === 'camel' && (
            <button
              type="button"
              className="btn btn--leaf btn--wide"
              disabled={!actions.camelRelease}
              onClick={() => onActivate('release')}
            >
              <Shield size={20} weight="fill" aria-hidden />
              {power.stored > 0
                ? `Release +${Math.max(3, power.stored)} at rival`
                : 'Nothing stored yet'}
            </button>
          )}

          {power.animal === 'raccoon' && (
            <button
              type="button"
              className="btn btn--primary btn--wide"
              disabled={!actions.raccoon}
              onClick={() => onActivate('raccoon')}
            >
              <Hand size={20} weight="fill" aria-hidden />
              {power.uses === 0 ? 'Pickpocket' : 'Pickpocket use 2'}
            </button>
          )}

          {blocked && (
            <p className="power-blocked" role="status">
              {blocked}
            </p>
          )}

          {!blocked && (
            <p className="power-ready-note">
              <Check size={16} weight="bold" aria-hidden /> Ready to use. Powers stay
              active for the whole match.
            </p>
          )}
        </>
      )}

      {pendingYours && pending?.type === 'giraffe' && (
        <GiraffeResolution
          pending={pending}
          side={side}
          now={now}
          onResolve={onResolveGiraffe}
        />
      )}

      {pendingYours && pending?.type === 'raccoon' && (
        <div className="raccoon-resolution">
          <div className="power-window-timer">
            <Lightning size={15} weight="fill" aria-hidden />
            Auto-return in {secondsLeft(pending.deadline, now)}s
          </div>
          <div className="raccoon-resolution__section">
            <div className="raccoon-resolution__head">
              <h3>Stolen cards</h3>
              <span>{stolen.length} cards</span>
            </div>
            <div className="raccoon-stolen">
              {stolen.map((card) => {
                const selected = returnStolenId === card.id;
                return (
                  <div className="raccoon-stolen__item" key={card.id}>
                    <Card
                      face={card.face}
                      side={side}
                      size="sm"
                      selected={selected}
                      onClick={() => setReturnStolenId(selected ? null : card.id)}
                      label={`${selected ? 'Selected to return' : 'Keep'} ${faceName(card.face)}`}
                    />
                    <span className={`raccoon-stolen__tag ${selected ? 'is-return' : ''}`}>
                      {selected ? 'Return' : 'Keep'}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="muted">
              Choose one stolen card to return if you want to keep the other.
            </p>
          </div>

          <div className="raccoon-resolution__section">
            <div className="raccoon-resolution__head">
              <h3>Send back from your hand</h3>
              <span>
                {ownIds.length}/{ownLimit} selected
              </span>
            </div>
            <div className="raccoon-hand">
              {hand.map((card) => {
                const selected = ownIds.includes(card.id);
                return (
                  <Card
                    key={card.id}
                    face={card.face}
                    side={side}
                    size="xs"
                    selected={selected}
                    onClick={() => toggleOwn(card.id)}
                    label={`${selected ? 'Selected' : 'Select'} ${faceName(card.face)}`}
                  />
                );
              })}
            </div>
          </div>

          <div className="raccoon-actions">
            <button
              type="button"
              className="btn btn--white btn--wide"
              onClick={() => onResolveRaccoon('returnBoth')}
            >
              Return both stolen cards
              {pending.use === 1 && <span className="btn__note">unlocks use 2</span>}
            </button>
            <div className="raccoon-actions__split">
              <button
                type="button"
                className="btn btn--primary"
                disabled={!returnStolenId || ownIds.length !== 1}
                onClick={() =>
                  onResolveRaccoon('keepOne', {
                    returnStolenId: returnStolenId || undefined,
                    ownCardIds: ownIds,
                  })
                }
              >
                Keep one + send one
              </button>
              <button
                type="button"
                className="btn btn--coral"
                disabled={ownIds.length !== 2}
                onClick={() =>
                  onResolveRaccoon('keepBoth', { ownCardIds: ownIds })
                }
              >
                Keep both + send two
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function GiraffeResolution({
  pending,
  side,
  now,
  onResolve,
}: {
  pending: PendingPower;
  side: Side;
  now: number;
  onResolve: (cardId?: string | null) => void;
}) {
  const cards = pending.cards || [];
  const inspect = pending.stage === 'inspect';
  return (
    <div className="giraffe-resolution">
      <div className="power-window-timer">
        <Eye size={15} weight="fill" aria-hidden />
        {inspect ? 'Private peek' : 'Choose a card to eat'} · auto-picks in{' '}
        {secondsLeft(pending.deadline, now)}s
      </div>
      <p>
        {inspect
          ? `This is ${pending.targetName}'s hand. Take a good look — nothing is removed.`
          : `Pick one card from ${pending.targetName}'s hand. It is eaten, revealed to the table, and removed from play.`}
      </p>
      {cards.length > 0 ? (
        <div className="giraffe-hand">
          {cards.map((card) => (
            <Card
              key={card.id}
              face={card.face}
              side={side}
              size="sm"
              onClick={inspect ? undefined : () => onResolve(card.id)}
              label={
                inspect
                  ? `Rival card ${faceName(card.face)}`
                  : `Eat ${faceName(card.face)}`
              }
            />
          ))}
        </div>
      ) : (
        <p className="muted">The rival hand is empty.</p>
      )}
      {inspect && (
        <button
          type="button"
          className="btn btn--primary btn--wide"
          onClick={() => onResolve(null)}
        >
          <Check size={20} weight="bold" aria-hidden />
          Done peeking
        </button>
      )}
      {!inspect && cards.length > 0 && (
        <button type="button" className="btn btn--ghost btn--wide" onClick={() => onResolve(null)}>
          Let the server pick
        </button>
      )}
    </div>
  );
}

function blockReason(
  power: PowerView,
  actions: PowerActions,
  turn: GameState['turn'],
) {
  if (power.disabled) return 'Your animal power is disabled by venom.';
  if (!turn.isYourTurn) return 'You can only use a power on your own turn.';
  if (power.animal === 'camel') {
    if (actions.camelRelease) return null;
    if (power.stored <= 0) return 'Nothing stored yet. Absorb a penalty first.';
    return 'The power window is closed right now.';
  }
  if (power.charges <= 0) return 'No power charges left this match.';
  if (power.animal === 'giraffe') {
    if (actions.giraffe) return null;
    return 'The rival needs enough cards for this peek.';
  }
  if (power.animal === 'raccoon') {
    if (actions.raccoon) return null;
    if (power.uses === 1 && !power.use2Unlocked) {
      return 'Pickpocket use 2 was forfeited when you kept a stolen card.';
    }
    if (power.uses >= 2) return 'Pickpocket is used up.';
    return 'The rival needs at least two cards.';
  }
  if (power.animal === 'snake') {
    if (actions.snakeVenom || actions.snakeQuick) return null;
    return 'Both snake techniques are spent.';
  }
  return null;
}
