import { PawPrint } from '@phosphor-icons/react';
import { ANIMAL_INFO } from '../game/constants';
import { AnimalAvatar } from '../art/AnimalAvatar';
import { TimerRing } from './TimerRing';
import type { PowerView, Side } from '../game/types';

export function PowerDock({
  power,
  side,
  seconds,
  active,
  quick,
  onOpen,
}: {
  power: PowerView;
  side: Side;
  seconds: number;
  active: boolean;
  quick: boolean;
  onOpen: () => void;
}) {
  const info = ANIMAL_INFO[power.animal];
  const available = powerAvailable(power);
  const state = powerState(power);
  const glow = power.animal === 'camel' && power.stored > 0;

  return (
    <div className={`power-dock ${glow ? 'is-ready' : ''}`}>
      <TimerRing
        seconds={seconds}
        active={active}
        quick={quick}
        size={58}
        label={active ? `Your turn: ${seconds} seconds left` : 'Your animal power'}
      >
        <div
          className="power-dock__avatar"
          style={{
            ['--seat-accent' as string]: info.accent,
            ['--seat-soft' as string]: info.soft,
          }}
        >
          <AnimalAvatar animal={power.animal} mood={active ? 'focused' : 'idle'} />
        </div>
      </TimerRing>

      <button
        type="button"
        className={`power-dock__button ${available ? 'is-available' : ''} ${
          power.disabled ? 'is-disabled' : ''
        }`}
        onClick={onOpen}
        aria-label={`${info.name} power: ${info.power}. ${state}`}
      >
        <span className="power-dock__text">
          <span className="power-dock__eyebrow">Animal power</span>
          <strong>{info.power}</strong>
          <span className="power-dock__state">{state}</span>
        </span>
        <span className="power-dock__charges" aria-hidden>
          {Array.from({ length: Math.max(power.maxCharges, 1) }).map((_, index) => (
            <PawPrint
              key={index}
              size={14}
              weight="fill"
              className={index < power.charges ? 'is-full' : 'is-empty'}
            />
          ))}
        </span>
      </button>
      <span className="sr-only">{side === 'light' ? 'Light side' : 'Dark side'}</span>
    </div>
  );
}

function powerAvailable(power: PowerView) {
  if (power.disabled) return false;
  if (power.charges <= 0) return false;
  if (power.animal === 'camel') return power.stored > 0;
  if (power.animal === 'raccoon') return power.uses < 2 && (power.uses === 0 || power.use2Unlocked);
  return true;
}

function powerState(power: PowerView) {
  if (power.disabled) return 'Venom-locked';
  if (power.animal === 'giraffe') {
    if (power.charges <= 0) return 'Power spent';
    return power.charges >= 2 ? 'Peek, then eat a card' : 'Inspect the rival hand';
  }
  if (power.animal === 'camel') {
    if (power.stored > 0) return `Release +${Math.max(3, power.stored)}`;
    if (power.charges <= 0) return 'Absorb already used';
    return 'Absorb the next penalty';
  }
  if (power.animal === 'snake') {
    if (power.charges <= 0) return 'Power spent';
    const venom = power.venomUsed ? 'Venom used' : 'Venom ready';
    const quick = power.quickUsed ? 'Quick used' : 'Quick ready';
    return `${venom} · ${quick}`;
  }
  if (power.animal === 'raccoon') {
    if (power.uses >= 2) return 'Pickpocket used up';
    if (power.uses === 1) {
      return power.use2Unlocked ? 'Use 2 ready' : 'Use 2 forfeited';
    }
    return 'Steal two cards';
  }
  return '';
}
