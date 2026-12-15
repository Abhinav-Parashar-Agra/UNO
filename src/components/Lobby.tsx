import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Hash,
  Play,
  Robot,
  UsersThree,
  WifiSlash,
} from '@phosphor-icons/react';
import { ANIMAL_INFO } from '../game/constants';
import { AnimalAvatar } from '../art/AnimalAvatar';
import { BrandMark } from './Logo';
import { useGame } from '../game/useGame';
import type { RoomPlayer } from '../game/types';

export function Lobby() {
  const { room, playerId, startMatch, leaveRoom, connected } = useGame();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(id);
  }, [copied]);

  if (!room) return null;

  const you = room.players.find((p) => p.id === playerId) || room.players[0];
  const rival = room.players.find((p) => p.id !== you?.id);
  const isHost = room.hostId === playerId;
  const isSolo = room.mode === 'solo';
  const canStart = isHost && room.players.length === 2 && connected;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const shareInvite = async () => {
    const text = `Join my WILD FLIP table — room code ${room.code}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'WILD FLIP', text });
      } else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
    } catch {
      /* cancelled */
    }
  };

  return (
    <main className="screen lobby-screen">
      <div className="screen__pattern" aria-hidden />
      <header className="lobby__topbar">
        <button type="button" className="btn btn--ghost btn--sm" onClick={leaveRoom}>
          <ArrowLeft size={18} weight="bold" aria-hidden />
          Leave
        </button>
        <BrandMark>WILD FLIP</BrandMark>
        <span className={`connection-pill ${connected ? 'is-on' : 'is-off'}`}>
          {connected ? (
            <>
              <span className="connection-pill__dot" aria-hidden />
              Online
            </>
          ) : (
            <>
              <WifiSlash size={16} weight="bold" aria-hidden />
              Offline
            </>
          )}
        </span>
      </header>

      <div className="lobby__wrap">
        <div className="lobby__heading">
          <p className="eyebrow">
            {isSolo ? 'Solo duel' : 'Room code duel'} · {room.code}
          </p>
          <h1>
            {rival
              ? 'Both seats are filled'
              : isSolo
                ? 'Your table is ready'
                : 'Waiting for a rival'}
          </h1>
          <p>
            {rival
              ? isHost
                ? 'Press Start when you are ready. The animals will take it from there.'
                : 'The host will start the duel. Check your animal power while you wait.'
              : 'Share the room code. Your rival will appear on the other side of the table.'}
          </p>
        </div>

        <div className="lobby-table">
          <div className="lobby-table__shadow" aria-hidden />
          <div className="lobby-table__felt" aria-hidden>
            <span className="lobby-table__line" />
          </div>

          <PlayerSeat
            player={you}
            side="left"
            isYou
            isHost={you?.isHost}
            isBot={Boolean(you?.isBot)}
          />

          <div className="lobby-table__center">
            {isSolo ? (
              <div className="lobby-code lobby-code--solo">
                <Robot size={24} weight="fill" aria-hidden />
                <span>Solo</span>
                <small>Server-run rival</small>
              </div>
            ) : (
              <div className="lobby-code">
                <span className="lobby-code__label">
                  <Hash size={14} weight="bold" aria-hidden />
                  Room code
                </span>
                <strong>{room.code}</strong>
                <div className="lobby-code__buttons">
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={copyCode}
                    aria-label="Copy room code"
                  >
                    {copied ? (
                      <Check size={16} weight="bold" aria-hidden />
                    ) : (
                      <Copy size={16} weight="bold" aria-hidden />
                    )}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button type="button" className="mini-btn" onClick={shareInvite}>
                    <UsersThree size={16} weight="bold" aria-hidden />
                    Invite
                  </button>
                </div>
              </div>
            )}
            <div className="lobby-vs" aria-hidden>
              <span>VS</span>
            </div>
          </div>

          {rival ? (
            <PlayerSeat
              player={rival}
              side="right"
              isHost={rival.isHost}
              isBot={rival.isBot}
            />
          ) : (
            <div className="player-seat player-seat--right player-seat--empty">
              <div className="player-seat__avatar player-seat__avatar--empty" aria-hidden>
                <span>?</span>
              </div>
              <div className="player-seat__meta">
                <span className="player-seat__name">Open seat</span>
                <span className="player-seat__animal">Waiting for a rival…</span>
              </div>
              <span className="seat-pulse" aria-hidden />
            </div>
          )}
        </div>

        <div className="lobby__actions">
          {isHost ? (
            <button
              type="button"
              className="btn btn--primary btn--xl lobby-start"
              onClick={startMatch}
              disabled={!canStart}
            >
              <Play size={24} weight="fill" aria-hidden />
              Start Duel
            </button>
          ) : (
            <div className="lobby-waiting" role="status">
              <span className="waiting-dots" aria-hidden>
                <i />
                <i />
                <i />
              </span>
              Waiting for the host to start
            </div>
          )}
          {!rival && (
            <p className="lobby__hint">
              {isSolo
                ? 'Setting the table…'
                : 'Tip: send the code to a friend. This seat fills automatically when they join.'}
            </p>
          )}
          {isHost && !canStart && rival && (
            <p className="lobby__hint">Reconnecting to the table…</p>
          )}
        </div>

        <div className="lobby__powers">
          {(rival ? [you, rival] : [you]).filter(Boolean).map((player) => (
            <div key={player!.id} className="lobby-power">
              <span
                className="lobby-power__dot"
                style={{
                  background: ANIMAL_INFO[player!.animal].accent,
                }}
                aria-hidden
              />
              <span>
                <strong>{player!.id === playerId ? 'Your power' : `${player!.name}'s power`}</strong>
                {ANIMAL_INFO[player!.animal].name} · {ANIMAL_INFO[player!.animal].power}
              </span>
            </div>
          ))}
        </div>
      </div>

      <footer className="lobby__footer">
        <span>Names and animals are locked when the duel starts.</span>
        <span>One round · First empty hand wins</span>
      </footer>
    </main>
  );
}

function PlayerSeat({
  player,
  side,
  isYou = false,
  isHost = false,
  isBot = false,
}: {
  player?: RoomPlayer;
  side: 'left' | 'right';
  isYou?: boolean;
  isHost?: boolean;
  isBot?: boolean;
}) {
  if (!player) return null;
  const info = ANIMAL_INFO[player.animal];
  return (
    <div className={`player-seat player-seat--${side}`}>
      <div
        className="player-seat__avatar"
        style={{ ['--seat-accent' as string]: info.accent, ['--seat-soft' as string]: info.soft }}
      >
        <AnimalAvatar animal={player.animal} mood={isYou ? 'happy' : 'idle'} />
      </div>
      <div className="player-seat__meta">
        <span className="player-seat__name">
          {player.name}
          {isYou && <span className="tag tag--you">You</span>}
          {isHost && <Crown size={16} weight="fill" className="tag-crown" aria-label="Host" />}
        </span>
        <span className="player-seat__animal">
          {info.name} · {info.power}
        </span>
        {isBot && (
          <span className="player-seat__bot">
            <Robot size={14} weight="fill" aria-hidden />
            Table AI
          </span>
        )}
      </div>
    </div>
  );
}
