import { AnimatePresence, motion } from 'framer-motion';
import { House, SpinnerGap, WifiSlash } from '@phosphor-icons/react';
import { useGame } from '../game/useGame';
import { BrandMark } from './Logo';

export function ReconnectOverlay() {
  const { connected, rejoining, room, leaveRoom } = useGame();
  const show = Boolean(room || rejoining) && (!connected || rejoining);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="reconnect-layer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="status"
          aria-live="assertive"
        >
          <div className="reconnect__card">
            <BrandMark>WILD FLIP</BrandMark>
            <span className="reconnect__icon">
              {connected ? (
                <SpinnerGap size={34} weight="bold" className="spin" aria-hidden />
              ) : (
                <WifiSlash size={34} weight="bold" aria-hidden />
              )}
            </span>
            <h1>{connected ? 'Finding your table' : 'Connection lost'}</h1>
            <p>
              {connected
                ? 'Picking up your hand and pushing your seat back in…'
                : 'The table is holding your seat. We will reconnect automatically.'}
            </p>
            <div className="reconnect__dots" aria-hidden>
              <i />
              <i />
              <i />
            </div>
            <button type="button" className="btn btn--white btn--sm" onClick={leaveRoom}>
              <House size={18} weight="fill" aria-hidden />
              Back to menu
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
