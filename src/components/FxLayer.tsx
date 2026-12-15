import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowsClockwise,
  Eye,
  Hand,
  Lightning,
  Megaphone,
  Scales,
  Shield,
  Sparkle,
} from '@phosphor-icons/react';
import { AnimalAvatar } from '../art/AnimalAvatar';
import { faceName } from '../game/display';
import { useGame } from '../game/useGame';
import { useReducedMotion } from '../game/useNow';
import type { Animal, CardFace, FxEvent } from '../game/types';

type Burst = {
  title: string;
  detail: string;
  Icon: typeof Eye;
  tone: 'sun' | 'leaf' | 'coral' | 'plum' | 'sky';
  animal?: Animal;
};

function nameOf(event: FxEvent, game: ReturnType<typeof useGame>['game'], key = 'playerId') {
  const id = event[key] as string | undefined;
  const player = game?.players.find((p) => p.id === id);
  return player ? (player.isYou ? 'You' : player.name) : 'The rival';
}

function animalOf(
  event: FxEvent,
  game: ReturnType<typeof useGame>['game'],
  key = 'playerId',
) {
  const id = event[key] as string | undefined;
  return game?.players.find((p) => p.id === id)?.animal;
}

function burstFor(event: FxEvent, game: ReturnType<typeof useGame>['game']): Burst | null {
  switch (event.type) {
    case 'flip':
      return {
        title: 'The table flips',
        detail: `${event.side === 'light' ? 'Light' : 'Dark'} side is now active.`,
        Icon: ArrowsClockwise,
        tone: 'plum',
      };
    case 'challenge':
      return {
        title: event.success ? 'Challenge won!' : 'Challenge lost',
        detail: event.success
          ? 'They were hiding the colour. Four cards for them.'
          : 'The call was wrong. The challenger draws more.',
        Icon: Scales,
        tone: event.success ? 'leaf' : 'coral',
      };
    case 'power:giraffe':
      return {
        title: 'Peek & Snatch',
        detail: event.stage === 'eat' ? 'The giraffe chooses a card…' : 'A private peek…',
        Icon: Eye,
        tone: 'sun',
        animal: 'giraffe',
      };
    case 'power:giraffe:eat':
      return {
        title: 'Card eaten!',
        detail: `${nameOf(event, game)} ate ${faceName(event.face as CardFace)}.`,
        Icon: Eye,
        tone: 'sun',
        animal: 'giraffe',
      };
    case 'power:giraffe:inspect':
      return {
        title: 'Private peek',
        detail: 'The giraffe saw the rival hand. Only they know what is there.',
        Icon: Eye,
        tone: 'sun',
        animal: 'giraffe',
      };
    case 'power:snake:venom':
      return {
        title: 'Venom Bite',
        detail:
          event.outcome === 'disable'
            ? 'The rival animal power is disabled!'
            : event.burned
              ? 'A rival power charge was burned!'
              : 'No power charge was left to burn.',
        Icon: Sparkle,
        tone: 'leaf',
        animal: 'snake',
      };
    case 'power:snake:quick':
      return {
        title: 'Quick Strike',
        detail: 'The rival has five seconds on their next turn.',
        Icon: Lightning,
        tone: 'leaf',
        animal: 'snake',
      };
    case 'power:camel:absorb':
      return {
        title: `Camel absorbed +${String(event.total)}`,
        detail: 'The turn is skipped. The stored cards wait.',
        Icon: Shield,
        tone: 'coral',
        animal: 'camel',
      };
    case 'power:camel:release':
      return {
        title: 'Camel release!',
        detail: `${String(event.amount)} cards fired at the rival.`,
        Icon: Shield,
        tone: 'coral',
        animal: 'camel',
      };
    case 'power:raccoon':
      return {
        title: 'Pickpocket',
        detail: `Use ${String(event.use)} — two cards lifted from the rival hand.`,
        Icon: Hand,
        tone: 'plum',
        animal: 'raccoon',
      };
    case 'power:raccoon:resolve':
      return {
        title: 'Pickpocket resolved',
        detail:
          event.mode === 'returnBoth'
            ? 'Both stolen cards went back. Use 2 unlocked.'
            : event.mode === 'keepOne'
              ? 'One stolen card kept, one returned with one of theirs.'
              : 'Two stolen cards kept, two of theirs sent back.',
        Icon: Hand,
        tone: 'plum',
        animal: 'raccoon',
      };
    case 'uno:call':
      return {
        title: 'WILD! called',
        detail: `${nameOf(event, game)} is safe at one card.`,
        Icon: Megaphone,
        tone: 'sun',
      };
    case 'uno:catch':
      return {
        title: 'Caught!',
        detail: `${nameOf(event, game, 'catcherId')} caught ${nameOf(
          event,
          game,
          'playerId',
        )} — two cards.`,
        Icon: Megaphone,
        tone: 'coral',
      };
    default:
      return null;
  }
}

export function FxLayer() {
  const { fxQueue, dismissFx, game } = useGame();
  const reduced = useReducedMotion();
  const current = fxQueue[0];
  const burst = current ? burstFor(current, game) : null;

  useEffect(() => {
    if (!current) return;
    const duration = reduced ? 900 : current.type === 'flip' ? 1750 : 1500;
    const id = window.setTimeout(() => dismissFx(), duration);
    return () => window.clearTimeout(id);
  }, [current, dismissFx, reduced]);

  if (!current || !burst) return null;
  const Icon = burst.Icon;
  const PowerAvatar = burst.animal ? AnimalAvatar : null;

  return (
    <div className="fx-layer" aria-live="polite" aria-atomic="true">
      <AnimatePresence mode="wait">
        <motion.div
          key={`${current.type}-${current.playerId || ''}-${current.deadline || ''}`}
          className={`fx-burst fx-burst--${burst.tone}`}
          initial={{ opacity: 0, y: 18, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        >
          {current.type === 'flip' && <span className="fx-burst__wipe" aria-hidden />}
          <span className="fx-burst__icon">
            {PowerAvatar ? (
              <PowerAvatar animal={burst.animal!} mood="focused" />
            ) : (
              <Icon size={28} weight="fill" aria-hidden />
            )}
          </span>
          <span className="fx-burst__copy">
            <strong>{burst.title}</strong>
            <small>{burst.detail}</small>
          </span>
          <span className="fx-burst__spark" aria-hidden />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
