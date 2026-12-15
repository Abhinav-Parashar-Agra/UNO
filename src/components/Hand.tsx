import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { CardView, Side } from '../game/types';
import { Card, CardBack, describeFace } from './Card';

const CARD_RATIO = 1.42;

export function Hand({
  hand,
  side,
  playableIds,
  forcedCardId,
  isYourTurn,
  dealing,
  onPlay,
}: {
  hand: CardView[];
  side: Side;
  playableIds: string[];
  forcedCardId: string | null;
  isYourTurn: boolean;
  dealing: boolean;
  onPlay: (card: CardView) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const compact = width > 0 && width < 620;
  const cardWidth = width === 0 ? 78 : compact ? 66 : width < 980 ? 80 : 94;
  const cardHeight = Math.round(cardWidth * CARD_RATIO);
  const count = hand.length;
  const center = (count - 1) / 2;
  const maxSpan = Math.max(cardWidth, Math.min(width - cardWidth - 16, cardWidth * 8.4));
  const step = count > 1 ? Math.min(cardWidth * 0.74, maxSpan / (count - 1)) : 0;
  const angleStep = count > 1 ? Math.min(compact ? 4.4 : 5.2, 30 / (count - 1)) : 0;

  return (
    <section
      className="hand"
      aria-label={`Your hand, ${count} card${count === 1 ? '' : 's'}`}
      style={{
        ['--hand-card-w' as string]: `${cardWidth}px`,
        ['--hand-card-h' as string]: `${cardHeight}px`,
      }}
    >
      <div className="hand__label">
        <span>Your hand</span>
        <span className="hand__count">
          {count} card{count === 1 ? '' : 's'}
        </span>
      </div>
      <div className="hand__fan" ref={ref}>
        {hand.map((card, index) => {
          const playable = playableIds.includes(card.id);
          const forced = forcedCardId === card.id;
          const x = (index - center) * step;
          const angle = (index - center) * angleStep;
          const lift =
            Math.abs(index - center) * (compact ? 2.4 : 3.4) +
            Math.pow(Math.abs(index - center), 1.6) * 0.8;
          return (
            <div
              key={card.id}
              className="hand-card"
              style={{
                ['--x' as string]: `${x}px`,
                ['--y' as string]: `${lift}px`,
                ['--rot' as string]: `${angle}deg`,
                zIndex: index + 1,
              }}
            >
              <motion.div
                className={`hand-card__inner ${dealing ? 'is-dealing' : 'is-revealed'} ${
                  forced ? 'is-forced' : ''
                }`}
                initial={dealing ? { y: -150, x: 0, opacity: 0, rotate: -10 } : false}
                animate={{ y: 0, x: 0, opacity: 1, rotate: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 240,
                  damping: 24,
                  delay: dealing ? index * 0.075 : 0,
                }}
              >
                {dealing ? (
                  <CardBack side={side} size="md" className="hand-card__back" />
                ) : (
                  <Card
                    face={card.face}
                    side={side}
                    playable={playable}
                    dimmed={!isYourTurn || !playable}
                    className="hand-card__face"
                    onClick={() => onPlay(card)}
                    label={`${describeFace(card.face)}${
                      playable ? ', playable' : ', not playable'
                    }`}
                  />
                )}
              </motion.div>
            </div>
          );
        })}
        {!count && (
          <div className="hand__empty" role="status">
            Your hand is empty. The duel is over.
          </div>
        )}
      </div>
    </section>
  );
}
