import { ANIMAL_INFO } from '../game/constants';
import { AnimalAvatar } from '../art/AnimalAvatar';
import { CardBack } from './Card';
import { TimerRing } from './TimerRing';
import type { PlayerView, Side } from '../game/types';

export function OpponentSeat({
  player,
  side,
  seconds,
  active,
  quick,
  dealing,
  unoAlert,
  thinking,
}: {
  player: PlayerView;
  side: Side;
  seconds: number;
  active: boolean;
  quick: boolean;
  dealing: boolean;
  unoAlert: boolean;
  thinking: boolean;
}) {
  const info = ANIMAL_INFO[player.animal];
  const visibleCards = Math.min(player.handCount, 11);
  const extra = player.handCount - visibleCards;
  const center = (visibleCards - 1) / 2;
  const step = Math.min(24, 150 / Math.max(visibleCards - 1, 1));

  return (
    <section className="opponent" aria-label={`${player.name}, ${player.handCount} cards`}>
      <div className={`opponent__fan ${dealing ? 'is-dealing' : ''}`} aria-hidden>
        {Array.from({ length: visibleCards }).map((_, index) => {
          const offset = index - center;
          return (
            <div
              key={index}
              className="opponent__card"
              style={{
                ['--x' as string]: `${offset * step}px`,
                ['--rot' as string]: `${offset * Math.min(4.2, 22 / Math.max(visibleCards - 1, 1))}deg`,
                ['--y' as string]: `${Math.abs(offset) * 1.7}px`,
                zIndex: index,
                animationDelay: dealing ? `${index * 0.06}s` : undefined,
              }}
            >
              <CardBack side={side} size="xs" />
            </div>
          );
        })}
        {extra > 0 && <span className="opponent__extra">+{extra}</span>}
      </div>

      <div className="opponent__identity">
        <TimerRing
          seconds={seconds}
          active={active}
          quick={quick}
          size={64}
          label={active ? `${player.name}: ${seconds} seconds left` : `${player.name}`}
        >
          <div
            className="opponent__avatar"
            style={{
              ['--seat-accent' as string]: info.accent,
              ['--seat-soft' as string]: info.soft,
            }}
          >
            <AnimalAvatar animal={player.animal} mood={active ? 'focused' : 'idle'} />
          </div>
        </TimerRing>
        <div className="opponent__meta">
          <div className="opponent__name-row">
            <h2>{player.name}</h2>
            {!player.connected && <span className="offline-dot">offline</span>}
            {unoAlert && <span className="uno-chip">WILD!</span>}
          </div>
          <p>
            {info.name} · {info.power}
          </p>
          <div className="opponent__status-row">
            <span className={`card-count ${unoAlert ? 'is-danger' : ''}`}>
              {player.handCount} card{player.handCount === 1 ? '' : 's'}
            </span>
            {thinking && (
              <span className="thinking" aria-label="Rival is thinking">
                <i />
                <i />
                <i />
              </span>
            )}
            {player.power.disabled && <span className="power-locked">Power locked</span>}
            {player.power.stored > 0 && (
              <span className="stored-chip">Holding +{player.power.stored}</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
