import { useState } from 'react';
import { BookOpen, PawPrint, Sparkle } from '@phosphor-icons/react';
import { ANIMALS, ANIMAL_INFO, POWER_DETAILS } from '../game/constants';
import { AnimalAvatar } from '../art/AnimalAvatar';
import { Modal } from './Modal';

type Tab = 'basics' | 'powers' | 'house';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'basics', label: 'The basics' },
  { id: 'powers', label: 'Animal powers' },
  { id: 'house', label: 'House rules' },
];

export function RulesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>('basics');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="How to play"
      eyebrow="WILD FLIP field guide"
      icon={<BookOpen size={24} weight="fill" aria-hidden />}
      size="lg"
      className="rules-modal"
    >
      <div className="segmented" role="tablist" aria-label="Rules sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`rules-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`rules-panel-${item.id}`}
            className={`segmented__item ${tab === item.id ? 'is-active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        className="rules-panel"
        role="tabpanel"
        id={`rules-panel-${tab}`}
        aria-labelledby={`rules-tab-${tab}`}
      >
        {tab === 'basics' && (
          <div className="rules-grid">
            <section className="rule-card">
              <h3>Set the table</h3>
              <p>
                Two players. Six cards each. The rest of the deck becomes the draw pile
                and one card starts the discard pile.
              </p>
              <p>
                Match the top card by <strong>colour</strong>, <strong>number</strong> or{' '}
                <strong>symbol</strong>. Wilds always play.
              </p>
            </section>
            <section className="rule-card">
              <h3>Two sides, one deck</h3>
              <p>
                Every card is double-sided. A <strong>Flip</strong> card turns the whole
                table over. Everything you hold changes with it.
              </p>
              <ul className="tick-list">
                <li>
                  <span className="side-dot side-dot--light" /> Light side: Draw One,
                  Reverse, Skip, Skip Everyone, Wild, Wild Draw Two, Flip.
                </li>
                <li>
                  <span className="side-dot side-dot--dark" /> Dark side: Draw Five,
                  Reverse, Skip, Skip Everyone, Wild, Wild Draw Colour, Flip.
                </li>
              </ul>
            </section>
            <section className="rule-card">
              <h3>Wild Draw Colour</h3>
              <p>
                Our custom dark-side wild. Pick a colour and the rival draws{' '}
                <strong>three</strong>. It is a house adaptation, not a classic card.
              </p>
            </section>
            <section className="rule-card">
              <h3>Call WILD!</h3>
              <p>
                When you are down to one card, call <strong>WILD!</strong> within five
                seconds. If the rival catches you first, you draw two.
              </p>
              <p className="muted">
                The call button lives at the bottom-left of the table. No sound — just a
                bright visual pop.
              </p>
            </section>
            <section className="rule-card">
              <h3>Win the duel</h3>
              <p>
                Empty your hand first. The winner glows green, the loser red, and the
                table returns to the menu.
              </p>
            </section>
            <section className="rule-card">
              <h3>Turn timer</h3>
              <p>
                You get 30 seconds per turn. Snake&apos;s Quick Strike cuts the rival&apos;s
                next turn to 5 seconds. Time out and the table plays a safe move for you.
              </p>
            </section>
          </div>
        )}

        {tab === 'powers' && (
          <div className="rules-powers">
            <p className="rules-lede">
              Your animal is assigned at random. Each power is usable on your own turn,
              before or after playing a card — never during a pending penalty or power.
            </p>
            {ANIMALS.map((animal) => {
              const info = ANIMAL_INFO[animal];
              return (
                <section
                  key={animal}
                  className="power-rule"
                  style={{ ['--power-accent' as string]: info.accent }}
                >
                  <div className="power-rule__head">
                    <AnimalAvatar animal={animal} className="power-rule__avatar" />
                    <div>
                      <p className="eyebrow">{info.name}</p>
                      <h3>{info.power}</h3>
                      <p>{info.short}</p>
                    </div>
                  </div>
                  <ul className="tick-list">
                    {POWER_DETAILS[animal].map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
              );
            })}
            <p className="rules-note">
              <Sparkle size={16} weight="fill" aria-hidden /> Powers are not cards. They
              cannot be stolen by the Raccoon or eaten by the Giraffe.
            </p>
          </div>
        )}

        {tab === 'house' && (
          <div className="rules-grid">
            <section className="rule-card rule-card--accent">
              <h3>Chain your plays</h3>
              <p>
                Keep playing any number of legal cards in one turn. When you are done,
                hit <strong>Pass</strong> to hand the turn over.
              </p>
            </section>
            <section className="rule-card rule-card--accent">
              <h3>Draw one, play it or stop</h3>
              <p>
                If you cannot play, draw one card. If it is legal, you must play it and
                the turn ends. If it is not, the turn ends immediately.
              </p>
            </section>
            <section className="rule-card rule-card--accent">
              <h3>Penalties stack</h3>
              <p>
                Draw cards pile onto the incoming total. Answer with another draw card to
                pass the growing stack on, or draw the whole thing. This is an intentional
                house rule.
              </p>
            </section>
            <section className="rule-card rule-card--accent">
              <h3>Wild Draw Two challenge</h3>
              <p>
                If you suspect the Wild Draw Two player was holding the previous colour,
                challenge it. If you are right, they draw four and you play on. If you are
                wrong, you draw the stack plus two.
              </p>
            </section>
            <section className="rule-card rule-card--accent">
              <h3>Powers extend the clock</h3>
              <p>
                Opening a power gives you extra time to resolve it. The timer stays
                authoritative on the server.
              </p>
            </section>
            <section className="rule-card rule-card--accent">
              <h3>No scoring marathon</h3>
              <p>
                One round, one winner. No 500-point match. Keep the table quick and
                punchy.
              </p>
            </section>
          </div>
        )}
      </div>

      <p className="rules-legal">
        <PawPrint size={16} weight="fill" aria-hidden /> WILD FLIP is an original game
        with original art and rules. It is not affiliated with, endorsed by, or sponsored
        by any card-game trademark owner.
      </p>
    </Modal>
  );
}
