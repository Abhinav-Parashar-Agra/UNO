import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  Cards,
  ClockCounterClockwise,
  Copy,
  Megaphone,
  Moon,
  Sun,
  UsersThree,
  WarningCircle,
} from '@phosphor-icons/react';
import { COLOR_INFO } from '../game/constants';
import { faceName, secondsLeft } from '../game/display';
import { useGame } from '../game/useGame';
import { useServerNow } from '../game/useNow';
import type { CardView, Color } from '../game/types';
import { ActivityModal } from './ActivityModal';
import { ActionBar } from './ActionBar';
import { BrandMark } from './Logo';
import { Card, CardBack } from './Card';
import { ColorPicker } from './ColorPicker';
import { GameOver } from './GameOver';
import { Hand } from './Hand';
import { Modal } from './Modal';
import { OpponentSeat } from './OpponentSeat';
import { PenaltySheet } from './PenaltySheet';
import { PowerDock } from './PowerDock';
import { PowerModal } from './PowerModal';
import { RulesModal } from './RulesModal';

type ColorChoice = { cardId: string; context: 'play' | 'stack' };

export function GameScreen() {
  const {
    room,
    game,
    notify,
    leaveRoom,
    playCard,
    pass,
    draw,
    callUno,
    catchUno,
    respondPenalty,
    activatePower,
    resolveGiraffe,
    resolveRaccoon,
    startSolo,
  } = useGame();
  const now = useServerNow(game?.serverTime);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [powerOpen, setPowerOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [colorChoice, setColorChoice] = useState<ColorChoice | null>(null);
  const [copied, setCopied] = useState(false);

  const pendingPowerKey = game?.pendingPower?.isYours
    ? `${game.pendingPower.type}-${game.pendingPower.stage}-${game.pendingPower.use}-${game.pendingPower.deadline}`
    : null;
  const penaltyKey = game?.pendingPenalty?.isYourResponse
    ? `${game.pendingPenalty.total}-${game.pendingPenalty.deadline}`
    : null;

  useEffect(() => {
    if (pendingPowerKey) {
      setPowerOpen(true);
      setRulesOpen(false);
      setActivityOpen(false);
      setColorChoice(null);
      setLeaveOpen(false);
    } else {
      setPowerOpen(false);
    }
  }, [pendingPowerKey]);

  useEffect(() => {
    if (penaltyKey) {
      setPowerOpen(false);
      setRulesOpen(false);
      setActivityOpen(false);
      setColorChoice(null);
      setLeaveOpen(false);
    }
  }, [penaltyKey]);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  const opponent = game?.players.find((p) => !p.isYou) || game?.players[0];
  const you = game?.players.find((p) => p.isYou) || game?.players[0];
  const opponentRoom = room?.players.find((p) => p.id === opponent?.id);
  const isDealing = room?.phase === 'dealing' || game?.phase === 'dealing';
  const isOver = game?.phase === 'gameover' || room?.phase === 'gameover';
  const turnSeconds = secondsLeft(game?.turn.deadline, now);
  const unoActive = Boolean(game?.uno && !game.uno.called && !game.uno.caught);
  const unoForYou = Boolean(game?.uno?.canCall);
  const unoCatch = Boolean(game?.uno?.canCatch);
  const unoSeconds = secondsLeft(game?.uno?.deadline, now);
  const unoAlert = Boolean(
    game?.uno && opponent && game.uno.playerId === opponent.id && unoActive,
  );
  const callAvailable = unoForYou || unoCatch;

  const activeColor = game?.activeColor ? COLOR_INFO[game.activeColor] : null;
  const latestLog = game?.logs[game.logs.length - 1];

  const status = useMemo(() => {
    if (!game) return '';
    if (game.pendingPenalty?.isYourResponse) return `Penalty: +${game.pendingPenalty.total}`;
    if (game.pendingPenalty) return 'Penalty response';
    if (game.pendingPower?.isYours) return 'Power window';
    if (game.pendingPower) return 'Rival power';
    if (game.uno?.canCall) return 'Call WILD!';
    if (game.uno?.canCatch) return 'Catch them!';
    if (game.uno?.called) return 'WILD! called';
    if (game.turn.isYourTurn) return 'Your turn';
    return `${opponent?.name || 'Rival'}'s turn`;
  }, [game, opponent?.name]);

  if (!room || !game || !game.you || !you || !opponent) {
    return (
      <main className="screen loading-screen">
        <div className="screen__pattern" aria-hidden />
        <div className="loading-card">
          <BrandMark>WILD FLIP</BrandMark>
          <span className="loading-spinner" aria-hidden />
          <p>Setting the table…</p>
        </div>
      </main>
    );
  }

  const handlePlay = (card: CardView) => {
    if (isDealing || game.phase !== 'playing') return;
    if (!game.turn.isYourTurn) {
      notify('info', 'Wait for your turn.');
      return;
    }
    if (game.pendingPenalty) {
      notify('error', 'Resolve the incoming penalty first.');
      return;
    }
    if (game.pendingPower) {
      notify('info', 'Finish your animal power first.');
      return;
    }
    if (game.you?.forcedCardId && game.you.forcedCardId !== card.id) {
      notify('info', 'Play the card you just drew.');
      return;
    }
    if (!game.you?.playableIds.includes(card.id)) {
      notify('info', `${faceName(card.face)} does not match the pile.`);
      return;
    }
    if (!card.face.color) {
      setColorChoice({ cardId: card.id, context: 'play' });
      return;
    }
    playCard(card.id);
  };

  const handleDraw = () => {
    if (!game.turn.isYourTurn) {
      notify('info', 'Wait for your turn.');
      return;
    }
    if (game.you?.forcedCardId) {
      notify('info', 'Play the card you just drew.');
      return;
    }
    if (!game.turn.canDraw) {
      notify(
        'info',
        game.turn.playedThisTurn > 0
          ? 'You already played. Pass to end your turn.'
          : 'You have a legal play — choose a card.',
      );
      return;
    }
    draw();
  };

  const handlePass = () => {
    if (!game.turn.isYourTurn) {
      notify('info', 'Wait for your turn.');
      return;
    }
    if (!game.turn.canPass) {
      notify('info', 'Play a card before passing.');
      return;
    }
    pass();
  };

  const handleStack = (card: CardView) => {
    if (!game.pendingPenalty?.isYourResponse) return;
    if (!card.face.color) {
      setColorChoice({ cardId: card.id, context: 'stack' });
      return;
    }
    respondPenalty('stack', { cardId: card.id, color: card.face.color });
  };

  const handlePickColor = (color: Color) => {
    if (!colorChoice) return;
    if (colorChoice.context === 'play') {
      playCard(colorChoice.cardId, color);
    } else {
      respondPenalty('stack', { cardId: colorChoice.cardId, color });
    }
    setColorChoice(null);
  };

  const handlePower = (power: 'giraffe' | 'venom' | 'quick' | 'release' | 'raccoon') => {
    activatePower(power);
    if (power !== 'giraffe' && power !== 'raccoon') setPowerOpen(false);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
    } catch {
      notify('info', `Room code: ${room.code}`);
    }
  };

  const showCall = callAvailable && !isDealing && !isOver;
  const quick = game.turn.quickStrike && game.turn.isYourTurn;
  const actionHint =
    game.turn.isYourTurn && !isDealing && !isOver
      ? game.you.forcedCardId
        ? 'Play the drawn card'
        : game.turn.canDraw
          ? 'No match? Draw a card'
          : game.pendingPenalty || game.pendingPower
            ? 'Resolve the current action'
            : game.you.playableIds.length > 0
              ? 'Play a matching card'
              : null
      : null;

  return (
    <main className={`screen game-screen side-${game.side}`}>
      <div className="screen__pattern" aria-hidden />

      <header className="game__topbar">
        <div className="game__top-left">
          <button
            type="button"
            className="icon-btn game__leave"
            onClick={() => setLeaveOpen(true)}
            aria-label="Leave the table"
          >
            <ArrowLeft size={22} weight="bold" aria-hidden />
          </button>
          <BrandMark>WILD FLIP</BrandMark>
          {room.mode === 'multiplayer' ? (
            <button
              type="button"
              className="game__code"
              onClick={copyCode}
              aria-label={`Room code ${room.code}. Copy code.`}
            >
              {copied ? <Copy size={14} weight="bold" aria-hidden /> : <UsersThree size={14} weight="bold" aria-hidden />}
              <span>{copied ? 'Copied' : room.code}</span>
            </button>
          ) : (
            <span className="game__code game__code--solo">
              <UsersThree size={14} weight="bold" aria-hidden />
              Solo
            </span>
          )}
        </div>

        <div className="game__top-right">
          <span
            className={`side-pill side-pill--${game.side}`}
            aria-label={`${game.side} side${activeColor ? `, ${activeColor.name} active` : ''}`}
          >
            {game.side === 'light' ? (
              <Sun size={16} weight="fill" aria-hidden />
            ) : (
              <Moon size={16} weight="fill" aria-hidden />
            )}
            {game.side === 'light' ? 'Light' : 'Dark'}
            {activeColor && (
              <span
                className="side-pill__color"
                style={{ background: activeColor.hex }}
                aria-hidden
              />
            )}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setActivityOpen(true)}
            aria-label="Open table log"
          >
            <ClockCounterClockwise size={21} weight="bold" aria-hidden />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setRulesOpen(true)}
            aria-label="Open rules"
          >
            <BookOpen size={21} weight="bold" aria-hidden />
          </button>
        </div>
      </header>

      <div className="game__arena">
        <div className="table-surface" aria-hidden>
          <span className="table-surface__pattern" />
          <span className="table-surface__rim" />
        </div>

        <div className="game__status-strip">
          <span className={`turn-pill ${game.turn.isYourTurn ? 'is-you' : ''}`}>
            <span className="turn-pill__dot" aria-hidden />
            {status}
          </span>
          {game.turn.playedThisTurn > 0 && (
            <span className="played-pill">
              {game.turn.playedThisTurn} play{game.turn.playedThisTurn === 1 ? '' : 's'}
            </span>
          )}
          {latestLog && (
            <span className="log-ticker" key={latestLog.id}>
              {latestLog.text}
            </span>
          )}
        </div>

        <OpponentSeat
          player={opponent}
          side={game.side}
          seconds={turnSeconds}
          active={!game.turn.isYourTurn && !isDealing && !isOver}
          quick={game.turn.quickStrike && !game.turn.isYourTurn}
          dealing={isDealing}
          unoAlert={unoAlert}
          thinking={Boolean(opponentRoom?.isBot) && !game.turn.isYourTurn && !isOver}
        />

        <div className="table-center">
          <div className="pile pile--draw">
            <button
              type="button"
              className="draw-pile"
              onClick={handleDraw}
              disabled={!game.turn.canDraw || isDealing || isOver}
              aria-label={`Draw pile with ${game.drawCount} cards${
                game.turn.canDraw ? '. Draw a card.' : '. Drawing not available.'
              }`}
            >
              <div className="draw-pile__stack" aria-hidden>
                <CardBack side={game.side} size="md" className="draw-pile__card draw-pile__card--3" />
                <CardBack side={game.side} size="md" className="draw-pile__card draw-pile__card--2" />
                <CardBack side={game.side} size="md" className="draw-pile__card draw-pile__card--1" />
              </div>
              <span className="draw-pile__count">{game.drawCount}</span>
            </button>
            <span className="pile__label">
              Draw{game.turn.canDraw ? ' · tap' : ''}
            </span>
          </div>

          <div className="table-center__status">
            <div className="table-side">
              {game.side === 'light' ? (
                <Sun size={20} weight="fill" aria-hidden />
              ) : (
                <Moon size={20} weight="fill" aria-hidden />
              )}
              <span>{game.side === 'light' ? 'Light side' : 'Dark side'}</span>
            </div>
            <div className="active-color">
              <span
                className="active-color__dot"
                style={{ background: activeColor?.hex || '#B7A98A' }}
                aria-hidden
              />
              <span>{activeColor ? `${activeColor.name} active` : 'Wild'}</span>
            </div>
            <div className="table-center__timer" aria-label={`${turnSeconds} seconds left`}>
              {turnSeconds}s
            </div>
          </div>

          <div className="pile pile--discard">
            <div className="discard-pile">
              <span className="discard-pile__under discard-pile__under--1" aria-hidden />
              <span className="discard-pile__under discard-pile__under--2" aria-hidden />
              {game.topFace ? (
                <div className="discard-pile__card" key={`${game.rev}-${game.topFace.kind}-${game.topFace.value}`}>
                  <Card face={game.topFace} side={game.side} size="md" />
                </div>
              ) : (
                <span className="discard-pile__empty" aria-hidden>
                  <Cards size={24} weight="fill" />
                </span>
              )}
              {activeColor && (
                <span
                  className="discard-pile__glow"
                  style={{ ['--glow' as string]: activeColor.hex }}
                  aria-hidden
                />
              )}
            </div>
            <span className="pile__label">Discard</span>
          </div>
        </div>

        <AnimatePresence>
          {unoActive && (
            <motion.div
              className={`uno-pop ${unoForYou ? 'is-you' : 'is-catch'}`}
              initial={{ opacity: 0, y: -12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 340, damping: 24 }}
              role="status"
            >
              <span className="uno-pop__burst" aria-hidden>
                WILD!
              </span>
              <div className="uno-pop__copy">
                <strong>
                  {unoForYou
                    ? 'One card! Call WILD!'
                    : `${opponent.name} is down to one card!`}
                </strong>
                <span>
                  {unoForYou ? 'Tap the call button before the window closes.' : 'Catch them before they call it.'}
                </span>
              </div>
              <span className="uno-pop__timer">{unoSeconds}s</span>
            </motion.div>
          )}
        </AnimatePresence>

        {game.pendingPower && !game.pendingPower.isYours && (
          <div className="power-wait-banner" role="status">
            <WarningCircle size={18} weight="fill" aria-hidden />
            {game.pendingPower.ownerName} is using the {game.pendingPower.type} power…
            <span>{secondsLeft(game.pendingPower.deadline, now)}s</span>
          </div>
        )}

        {game.pendingPenalty && !game.pendingPenalty.isYourResponse && (
          <div className="power-wait-banner power-wait-banner--penalty" role="status">
            <WarningCircle size={18} weight="fill" aria-hidden />
            +{game.pendingPenalty.total} waiting on{' '}
            {game.players.find((p) => p.id === game.pendingPenalty?.responderId)?.name || 'the rival'}
            <span>{turnSeconds}s</span>
          </div>
        )}

        {isDealing && (
          <div className="dealing-banner" role="status">
            <Cards size={20} weight="fill" aria-hidden />
            Dealing six cards each…
          </div>
        )}

        <div className="game__controls">
          <div className="game__left-controls">
            <div className="call-slot">
              {showCall && (
                <button
                  type="button"
                  className={`call-btn ${unoForYou ? 'is-call' : 'is-catch'}`}
                  onClick={unoForYou ? callUno : catchUno}
                >
                  <span className="call-btn__icon">
                    <Megaphone size={22} weight="fill" aria-hidden />
                  </span>
                  <span className="call-btn__copy">
                    <strong>{unoForYou ? 'Call WILD!' : 'Catch!'}</strong>
                    <small>
                      {unoForYou ? 'Before the 5s window closes' : `${opponent.name} has one card`}
                    </small>
                  </span>
                  <span className="call-btn__timer">{unoSeconds}s</span>
                </button>
              )}
            </div>
            <PowerDock
              power={you.power}
              side={game.side}
              seconds={turnSeconds}
              active={game.turn.isYourTurn && !isDealing && !isOver}
              quick={quick}
              onOpen={() => setPowerOpen(true)}
            />
          </div>

          <ActionBar
            canPass={game.turn.canPass}
            canDraw={game.turn.canDraw}
            isYourTurn={game.turn.isYourTurn && !isOver}
            quick={quick}
            forced={Boolean(game.you.forcedCardId)}
            hint={actionHint}
            onPass={handlePass}
            onDraw={handleDraw}
          />
        </div>

        <Hand
          hand={game.you.hand}
          side={game.side}
          playableIds={game.you.playableIds}
          forcedCardId={game.you.forcedCardId}
          isYourTurn={game.turn.isYourTurn && !isDealing && !isOver}
          dealing={Boolean(isDealing)}
          onPlay={handlePlay}
        />
      </div>

      {game.phase === 'gameover' && (
        <GameOver
          game={game}
          room={room}
          onLeave={leaveRoom}
          onRematch={startSolo}
        />
      )}

      {game.pendingPenalty?.isYourResponse && (
        <PenaltySheet
          pending={game.pendingPenalty}
          side={game.side}
          hand={game.you.hand}
          now={now}
          onStack={handleStack}
          onDraw={() => respondPenalty('draw')}
          onAbsorb={() => respondPenalty('absorb')}
          onChallenge={() => respondPenalty('challenge')}
        />
      )}

      <PowerModal
        open={powerOpen}
        onClose={() => setPowerOpen(false)}
        power={you.power}
        actions={game.you.powerActions}
        turn={game.turn}
        pending={game.pendingPower?.isYours ? game.pendingPower : null}
        hand={game.you.hand}
        side={game.side}
        now={now}
        onActivate={handlePower}
        onResolveGiraffe={resolveGiraffe}
        onResolveRaccoon={resolveRaccoon}
      />

      <ColorPicker
        open={Boolean(colorChoice)}
        title={colorChoice?.context === 'stack' ? 'Choose a stack colour' : 'Choose a colour'}
        eyebrow={colorChoice?.context === 'stack' ? 'Wild draw card' : 'Wild card'}
        onClose={() => setColorChoice(null)}
        onPick={handlePickColor}
      />

      <ActivityModal
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
        logs={game.logs}
      />
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <Modal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Leave the table?"
        eyebrow="The duel is still live"
        icon={<ArrowLeft size={24} weight="bold" aria-hidden />}
        size="sm"
      >
        <p className="confirm-copy">
          Leaving forfeits the round and sends the win to your rival. In solo, the table
          is closed immediately.
        </p>
        <div className="confirm-actions">
          <button
            type="button"
            className="btn btn--coral btn--wide"
            onClick={() => {
              setLeaveOpen(false);
              leaveRoom();
            }}
            data-autofocus
          >
            Leave and forfeit
          </button>
          <button
            type="button"
            className="btn btn--white btn--wide"
            onClick={() => setLeaveOpen(false)}
          >
            Stay at the table
          </button>
        </div>
      </Modal>
    </main>
  );
}
