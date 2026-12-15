import { motion } from 'framer-motion';
import {
  ArrowClockwise,
  House,
  Sparkle,
  Trophy,
} from '@phosphor-icons/react';
import { ANIMAL_INFO } from '../game/constants';
import { AnimalAvatar } from '../art/AnimalAvatar';
import type { GameState, Room } from '../game/types';

export function GameOver({
  game,
  room,
  onLeave,
  onRematch,
}: {
  game: GameState;
  room: Room;
  onLeave: () => void;
  onRematch: () => void;
}) {
  if (!game.you || !game.winnerId) return null;
  const winner = game.players.find((p) => p.id === game.winnerId);
  const loser = game.players.find((p) => p.id !== game.winnerId);
  const youWon = game.youWon;
  const lastLog = game.logs[game.logs.length - 1]?.text;

  return (
    <div className="gameover-layer" role="dialog" aria-modal="true" aria-labelledby="gameover-title">
      <div className="gameover__scrim" />
      {youWon && (
        <div className="confetti" aria-hidden>
          {Array.from({ length: 18 }).map((_, index) => (
            <span
              key={index}
              style={{
                ['--i' as string]: index,
                ['--hue' as string]: ['#FFC83D', '#FF6B6B', '#45A85C', '#3D8DE0', '#FFF8E7'][
                  index % 5
                ],
              }}
            />
          ))}
        </div>
      )}
      <motion.div
        className={`gameover ${youWon ? 'is-win' : 'is-loss'}`}
        initial={{ opacity: 0, y: 34, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      >
        <div className="gameover__badge">
          {youWon ? (
            <Trophy size={34} weight="fill" aria-hidden />
          ) : (
            <Sparkle size={30} weight="fill" aria-hidden />
          )}
        </div>
        <p className="eyebrow">{youWon ? 'Table cleared' : 'Table lost'}</p>
        <h1 id="gameover-title" className={youWon ? 'win-text' : 'loss-text'}>
          {youWon ? 'You win!' : 'You lose'}
        </h1>
        <p className="gameover__lede">
          {winner && loser
            ? `${winner.name} emptied their hand first. ${lastLog || ''}`
            : lastLog || 'The round is over.'}
        </p>

        <div className="gameover__players">
          {winner && (
            <div className="result-row result-row--win">
              <div
                className="result-row__avatar"
                style={{ ['--seat-soft' as string]: ANIMAL_INFO[winner.animal].soft }}
              >
                <AnimalAvatar animal={winner.animal} mood="happy" />
              </div>
              <div className="result-row__copy">
                <strong>{winner.name}</strong>
                <span>{ANIMAL_INFO[winner.animal].name}</span>
              </div>
              <span className="result-row__status">Wins</span>
            </div>
          )}
          {loser && (
            <div className="result-row result-row--loss">
              <div
                className="result-row__avatar"
                style={{ ['--seat-soft' as string]: ANIMAL_INFO[loser.animal].soft }}
              >
                <AnimalAvatar animal={loser.animal} mood="sad" />
              </div>
              <div className="result-row__copy">
                <strong>{loser.name}</strong>
                <span>{ANIMAL_INFO[loser.animal].name}</span>
              </div>
              <span className="result-row__status">Loses</span>
            </div>
          )}
        </div>

        <div className="gameover__actions">
          {room.mode === 'solo' && (
            <button type="button" className="btn btn--primary btn--wide" onClick={onRematch}>
              <ArrowClockwise size={20} weight="bold" aria-hidden />
              Duel Again
            </button>
          )}
          <button type="button" className="btn btn--white btn--wide" onClick={onLeave}>
            <House size={20} weight="fill" aria-hidden />
            Back to Menu
          </button>
        </div>
        <p className="gameover__note">
          {room.mode === 'solo'
            ? 'A fresh animal and a fresh shuffle await.'
            : 'One round only. Start a new room from the menu for a rematch.'}
        </p>
      </motion.div>
    </div>
  );
}
