import { motion } from 'framer-motion';
import { ANIMAL_INFO } from '../game/constants';
import { AnimalAvatar } from '../art/AnimalAvatar';
import { useGame } from '../game/useGame';
import type { RoomPlayer } from '../game/types';

export function TableIntro() {
  const { room, playerId } = useGame();
  if (!room) return null;
  const you = room.players.find((p) => p.id === playerId) || room.players[0];
  const rival = room.players.find((p) => p.id !== you?.id);

  return (
    <main className="intro-screen" aria-label="Taking your seats at the table">
      <div className="screen__pattern" aria-hidden />
      <div className="intro__caption">
        <p className="eyebrow">Your seat is ready</p>
        <h1>{you ? `${you.name}, take the near seat` : 'Taking your seat'}</h1>
        <p>Look across the table. The duel begins in a heartbeat.</p>
      </div>

      <motion.div
        className="intro-camera"
        initial={{ scale: 1.02, y: 0 }}
        animate={{ scale: 2.15, y: '-7%' }}
        transition={{ duration: 2.1, delay: 0.85, ease: [0.65, 0, 0.35, 1] }}
      >
        <div className="intro-room">
          <div className="intro-table">
            <div className="intro-table__rim" aria-hidden />
            <div className="intro-table__felt" aria-hidden>
              <span className="intro-table__deck" />
              <span className="intro-table__discard" />
            </div>
            {rival && <CharacterSeat player={rival} position="far" />}
            {you && <CharacterSeat player={you} position="near" isYou />}
          </div>
        </div>
      </motion.div>

      <motion.div
        className="intro__fade"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 0.92] }}
        transition={{ duration: 3.1, times: [0, 0.78, 1], ease: 'easeIn' }}
        aria-hidden
      />
    </main>
  );
}

function CharacterSeat({
  player,
  position,
  isYou = false,
}: {
  player: RoomPlayer;
  position: 'near' | 'far';
  isYou?: boolean;
}) {
  const info = ANIMAL_INFO[player.animal];
  return (
    <div
      className={`char-seat char-seat--${position}`}
      style={{
        ['--char-accent' as string]: info.accent,
        ['--char-soft' as string]: info.soft,
      }}
    >
      <div className="char-seat__body" aria-hidden>
        <span className="char-seat__arm char-seat__arm--left" />
        <span className="char-seat__arm char-seat__arm--right" />
        <span className="char-seat__collar" />
      </div>
      <div className="char-seat__head">
        <AnimalAvatar animal={player.animal} mood={isYou ? 'happy' : 'focused'} />
      </div>
      <div className="char-seat__name">
        <strong>{player.name}</strong>
        <span>{isYou ? 'You' : info.name}</span>
      </div>
      <div className="char-seat__cards" aria-hidden>
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
