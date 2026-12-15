import { ClockCounterClockwise } from '@phosphor-icons/react';
import type { LogEntry } from '../game/types';
import { Modal } from './Modal';

export function ActivityModal({
  open,
  onClose,
  logs,
}: {
  open: boolean;
  onClose: () => void;
  logs: LogEntry[];
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Table log"
      eyebrow="What just happened"
      icon={<ClockCounterClockwise size={24} weight="bold" aria-hidden />}
      size="md"
      className="activity-modal"
    >
      <ol className="activity-list">
        {logs
          .slice()
          .reverse()
          .map((entry) => (
            <li key={entry.id}>
              <span className="activity-list__dot" aria-hidden />
              <span className="activity-list__text">{entry.text}</span>
              <time dateTime={new Date(entry.at).toISOString()}>
                {new Date(entry.at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </time>
            </li>
          ))}
      </ol>
      {!logs.length && <p className="muted">The table is quiet.</p>}
    </Modal>
  );
}
