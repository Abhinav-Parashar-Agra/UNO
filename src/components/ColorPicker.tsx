import { Check } from '@phosphor-icons/react';
import { COLOR_INFO, COLOR_ORDER } from '../game/constants';
import type { Color } from '../game/types';
import { Modal } from './Modal';

export function ColorPicker({
  open,
  title = 'Choose a colour',
  eyebrow = 'Wild card',
  onClose,
  onPick,
}: {
  open: boolean;
  title?: string;
  eyebrow?: string;
  onClose: () => void;
  onPick: (color: Color) => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      eyebrow={eyebrow}
      size="sm"
      className="color-modal"
    >
      <p className="color-modal__hint">
        The next card must match this colour, unless it is a wild.
      </p>
      <div className="color-grid" role="group" aria-label="Available colours">
        {COLOR_ORDER.map((color, index) => {
          const info = COLOR_INFO[color];
          return (
            <button
              key={color}
              type="button"
              className="color-choice"
              data-autofocus={index === 0 ? true : undefined}
              onClick={() => onPick(color)}
              style={{
                ['--swatch' as string]: info.hex,
                ['--swatch-soft' as string]: info.soft,
                ['--swatch-ink' as string]: info.ink,
              }}
            >
              <span className="color-choice__swatch" aria-hidden>
                <Check size={22} weight="bold" />
              </span>
              <span>{info.name}</span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
