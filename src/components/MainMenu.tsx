import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  PawPrint,
  Robot,
  UsersThree,
  WifiSlash,
} from '@phosphor-icons/react';
import { AnimalAvatar } from '../art/AnimalAvatar';
import { Card } from './Card';
import { Logo, BrandMark } from './Logo';
import { RulesModal } from './RulesModal';
import { useGame } from '../game/useGame';
import type { CardFace } from '../game/types';

const HERO_CARDS: Array<{ face: CardFace; rotate: number; x: number; y: number; z: number }> = [
  {
    face: { kind: 'number', color: 'red', value: 7, label: 'Number' },
    rotate: -20,
    x: -170,
    y: 26,
    z: 1,
  },
  {
    face: { kind: 'reverse', color: 'yellow', value: null, label: 'Reverse' },
    rotate: -10,
    x: -92,
    y: 4,
    z: 2,
  },
  {
    face: { kind: 'flip', color: null, value: null, label: 'Flip' },
    rotate: 0,
    x: 0,
    y: -16,
    z: 4,
  },
  {
    face: { kind: 'draw5', color: 'blue', value: null, label: 'Draw Five' },
    rotate: 10,
    x: 92,
    y: 4,
    z: 3,
  },
  {
    face: { kind: 'wild2', color: null, value: null, label: 'Wild Draw Two' },
    rotate: 20,
    x: 170,
    y: 26,
    z: 1,
  },
];

export function MainMenu() {
  const { name, setName, startSolo, setMenuView, connected } = useGame();
  const [rulesOpen, setRulesOpen] = useState(false);
  const nameId = useMemo(() => 'player-name', []);

  return (
    <main className="screen menu-screen">
      <div className="screen__pattern" aria-hidden />
      <header className="menu__topbar">
        <BrandMark>WILD FLIP</BrandMark>
        <div className="menu__top-actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setRulesOpen(true)}>
            <BookOpen size={18} weight="bold" aria-hidden />
            How to play
          </button>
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
        </div>
      </header>

      <div className="menu__layout">
        <section className="menu__copy">
          <Logo />
          <p className="menu__lede">
            Match colours. Flip the table.
            <br />
            Let your animal <em>loose</em>.
          </p>

          <div className="menu__name">
            <label htmlFor={nameId}>Your name</label>
            <div className="field field--name">
              <PawPrint size={20} weight="fill" aria-hidden />
              <input
                id={nameId}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Player"
                maxLength={18}
                autoComplete="nickname"
                spellCheck={false}
                enterKeyHint="done"
              />
              <span className="field__count">{name.trim().length}/18</span>
            </div>
          </div>

          <div className="menu__actions">
            <button
              type="button"
              className="menu-action menu-action--solo"
              onClick={startSolo}
              disabled={!connected}
            >
              <span className="menu-action__icon">
                <Robot size={30} weight="fill" aria-hidden />
              </span>
              <span className="menu-action__text">
                <strong>Single Player</strong>
                <small>Face a table AI</small>
              </span>
              <ArrowRight size={24} weight="bold" aria-hidden />
            </button>
            <button
              type="button"
              className="menu-action menu-action--multi"
              onClick={() => setMenuView('multi')}
              disabled={!connected}
            >
              <span className="menu-action__icon">
                <UsersThree size={30} weight="fill" aria-hidden />
              </span>
              <span className="menu-action__text">
                <strong>Multiplayer</strong>
                <small>Duel with a room code</small>
              </span>
              <ArrowRight size={24} weight="bold" aria-hidden />
            </button>
          </div>

          <div className="menu__footnote">
            <span className="mini-badge">1v1</span>
            <span>One round. One winner. Four very dramatic animals.</span>
          </div>
        </section>

        <section className="menu__art" aria-hidden>
          <div className="hero-stage">
            <div className="hero-glow" />
            <div className="hero-avatar hero-avatar--giraffe">
              <AnimalAvatar animal="giraffe" mood="happy" />
            </div>
            <div className="hero-avatar hero-avatar--raccoon">
              <AnimalAvatar animal="raccoon" mood="idle" />
            </div>
            <div className="hero-avatar hero-avatar--snake">
              <AnimalAvatar animal="snake" mood="focused" />
            </div>
            <div className="hero-avatar hero-avatar--camel">
              <AnimalAvatar animal="camel" mood="happy" />
            </div>

            <div className="hero-fan">
              {HERO_CARDS.map((item, index) => (
                <div
                  key={index}
                  className="hero-fan__card"
                  style={{
                    ['--rotate' as string]: `${item.rotate}deg`,
                    ['--x' as string]: `${item.x}px`,
                    ['--y' as string]: `${item.y}px`,
                    zIndex: item.z,
                  }}
                >
                  <Card face={item.face} side="light" size="lg" />
                </div>
              ))}
            </div>

            <div className="hero-sticker">
              <span>64</span>
              double-sided cards
            </div>
            <div className="hero-sticker hero-sticker--alt">
              <span>4</span>
              animal powers
            </div>
          </div>
        </section>
      </div>

      <footer className="menu__footer">
        <span>WILD FLIP · an original animal card duel</span>
        <span>No sound required · 30s turns · WILD!</span>
      </footer>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </main>
  );
}
