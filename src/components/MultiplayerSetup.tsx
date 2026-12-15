import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  DoorOpen,
  Hash,
  Key,
  PawPrint,
  Plus,
  UsersThree,
  WifiSlash,
} from '@phosphor-icons/react';
import { useGame } from '../game/useGame';
import { BrandMark } from './Logo';

export function MultiplayerSetup() {
  const { name, setName, joinRoom, createRoom, setMenuView, connected } = useGame();
  const [code, setCode] = useState('');
  const canJoin = code.length === 5 && connected;

  const submitJoin = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canJoin) return;
    joinRoom(code);
  };

  return (
    <main className="screen setup-screen">
      <div className="screen__pattern" aria-hidden />
      <header className="setup__topbar">
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => setMenuView('main')}
        >
          <ArrowLeft size={18} weight="bold" aria-hidden />
          Back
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
              Connecting
            </>
          )}
        </span>
      </header>

      <div className="setup__wrap">
        <div className="setup__intro">
          <span className="setup__icon">
            <UsersThree size={34} weight="fill" aria-hidden />
          </span>
          <p className="eyebrow">Two seats, one table</p>
          <h1>Multiplayer</h1>
          <p>
            Bring a rival. One of you creates a room, the other joins with the code.
            Names and animals are shown before the duel begins.
          </p>
        </div>

        <div className="setup__panel">
          <div className="setup__name">
            <label htmlFor="multiplayer-name">Your name</label>
            <div className="field">
              <PawPrint size={19} weight="fill" aria-hidden />
              <input
                id="multiplayer-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Player"
                maxLength={18}
                autoComplete="nickname"
                spellCheck={false}
                enterKeyHint="done"
              />
            </div>
          </div>

          <form className="setup-card setup-card--join" onSubmit={submitJoin}>
            <div className="setup-card__head">
              <span className="setup-card__icon setup-card__icon--join">
                <Key size={24} weight="fill" aria-hidden />
              </span>
              <div>
                <h2>Join a room</h2>
                <p>Have a code? Step right in.</p>
              </div>
            </div>
            <label className="sr-only" htmlFor="room-code">
              Five-character room code
            </label>
            <div className="code-field">
              <Hash size={20} weight="bold" aria-hidden />
              <input
                id="room-code"
                value={code}
                onChange={(event) =>
                  setCode(
                    event.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 5),
                  )
                }
                placeholder="CODE"
                maxLength={5}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                enterKeyHint="go"
              />
            </div>
            <button
              type="submit"
              className="btn btn--coral btn--wide"
              disabled={!canJoin}
            >
              <DoorOpen size={20} weight="bold" aria-hidden />
              Join Room
              <ArrowRight size={18} weight="bold" aria-hidden />
            </button>
            <p className="setup-card__hint">
              Codes use letters and numbers, never confusing 0/O or 1/I.
            </p>
          </form>

          <div className="setup-divider">
            <span>or start a fresh table</span>
          </div>

          <div className="setup-card setup-card--create">
            <div className="setup-card__head">
              <span className="setup-card__icon setup-card__icon--create">
                <Plus size={24} weight="bold" aria-hidden />
              </span>
              <div>
                <h2>Create a room</h2>
                <p>Get a shareable code and wait for your rival.</p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn--primary btn--wide"
              onClick={createRoom}
              disabled={!connected}
            >
              <Plus size={20} weight="bold" aria-hidden />
              Create Room
            </button>
          </div>
        </div>
      </div>

      <footer className="setup__footer">
        <span>Room codes are 5 characters.</span>
        <span>Matches start when the host presses Start.</span>
      </footer>
    </main>
  );
}
