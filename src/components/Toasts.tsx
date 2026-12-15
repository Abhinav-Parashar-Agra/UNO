import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle,
  Info,
  Megaphone,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useGame } from '../game/useGame';

const ICONS = {
  info: Info,
  error: WarningCircle,
  success: CheckCircle,
  uno: Megaphone,
};

export function Toasts() {
  const { toasts, dismissToast } = useGame();

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = ICONS[toast.kind] || Info;
          return (
            <motion.div
              key={toast.id}
              className={`toast toast--${toast.kind}`}
              initial={{ opacity: 0, x: 30, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              role={toast.kind === 'error' ? 'alert' : 'status'}
            >
              <span className="toast__icon">
                <Icon size={20} weight="fill" aria-hidden />
              </span>
              <span className="toast__text">{toast.text}</span>
              <button
                type="button"
                className="toast__close"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss message"
              >
                <X size={15} weight="bold" aria-hidden />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
