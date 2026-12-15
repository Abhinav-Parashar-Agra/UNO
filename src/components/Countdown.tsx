import { AnimatePresence, motion } from 'framer-motion';
import { Lightning } from '@phosphor-icons/react';
import { useGame } from '../game/useGame';
import { useServerNow } from '../game/useNow';

export function Countdown() {
  const { room } = useGame();
  const now = useServerNow(room?.serverTime);
  if (!room || room.phase !== 'countdown' || !room.countdownEndsAt) return null;
  const ms = Math.max(0, room.countdownEndsAt - now);
  const count = Math.max(1, Math.min(3, Math.ceil(ms / 1000)));

  return (
    <div className="countdown-layer" role="status" aria-live="assertive">
      <div className="countdown__scrim" />
      <div className="countdown__card">
        <p className="eyebrow">
          <Lightning size={16} weight="fill" aria-hidden />
          Duel starting
        </p>
        <div className="countdown__number-wrap" aria-hidden>
          <AnimatePresence>
            <motion.span
              key={count}
              className="countdown__number"
              initial={{ scale: 1.55, opacity: 0, rotate: -6 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 340, damping: 22 }}
            >
              {count}
            </motion.span>
          </AnimatePresence>
        </div>
        <p className="countdown__label">Take your seats</p>
        <p className="countdown__hint">The table flips in a moment.</p>
      </div>
    </div>
  );
}
