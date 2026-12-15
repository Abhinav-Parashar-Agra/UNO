import {
  COLORS,
  KIND_LABELS,
  cardLabel,
  createDeck,
  faceOf,
  isPenalty,
  isPlayable,
  otherSide,
  penaltyValue,
  publicFace,
  requiresColor,
} from './cards.js';
import { shuffle, cryptoInt } from './rng.js';

export const ANIMALS = ['giraffe', 'camel', 'snake', 'raccoon'];

export const ANIMAL_META = {
  giraffe: { name: 'Giraffe', power: 'Peek & Snatch', maxCharges: 2 },
  camel: { name: 'Camel', power: 'Absorb & Release', maxCharges: 1 },
  snake: { name: 'Snake', power: 'Venom & Quick Strike', maxCharges: 2 },
  raccoon: { name: 'Raccoon', power: 'Pickpocket', maxCharges: 2 },
};

export const DEFAULT_TURN_SECONDS = 30;
export const QUICK_STRIKE_SECONDS = 5;
export const UNO_WINDOW_MS = 5000;
export const POWER_WINDOW_MS = 20000;

const MAX_LOG = 40;
const VALID_COLORS = new Set(COLORS);

function initialPower(animal) {
  return {
    animal,
    charges: animal === 'camel' ? 1 : animal === 'raccoon' ? 1 : 2,
    disabled: false,
    // Camel
    stored: 0,
    absorbed: false,
    // Snake
    venomUsed: false,
    quickUsed: false,
    // Raccoon
    uses: 0,
    use2Unlocked: false,
  };
}

function error(message) {
  return { ok: false, error: message };
}

/**
 * Authoritative 1v1 match. Every random roll, shuffle and hidden hand lives
 * here on the server. `getView(playerId)` is the only serialisable surface
 * that clients should ever see.
 */
export class Match {
  constructor({
    players,
    mode = 'solo',
    rng = cryptoInt,
    now = Date.now,
    turnSeconds = DEFAULT_TURN_SECONDS,
    unoWindowMs = UNO_WINDOW_MS,
    firstPlayerId = null,
  }) {
    if (!Array.isArray(players) || players.length !== 2) {
      throw new Error('A match needs exactly two players.');
    }
    if (players[0].id === players[1].id) throw new Error('Players must be distinct.');
    if (players[0].animal === players[1].animal) {
      throw new Error('Each player needs a different animal.');
    }

    this.mode = mode;
    this.rng = rng;
    this.now = now;
    this.turnSeconds = turnSeconds;
    this.unoWindowMs = unoWindowMs;
    this.fixedFirstPlayerId = firstPlayerId;

    this.players = players.map((p, index) => ({
      id: p.id,
      name: String(p.name || `Player ${index + 1}`).slice(0, 24),
      animal: p.animal,
      hand: [],
      connected: p.connected !== false,
      power: initialPower(p.animal),
    }));

    this.phase = 'intro';
    this.side = 'light';
    this.activeColor = null;
    this.drawPile = [];
    this.discardPile = [];
    this.removed = [];
    this.turnPlayerId = null;
    this.turnDeadline = null;
    this.currentTurnSeconds = turnSeconds;
    this.playedThisTurn = 0;
    this.forcedCardId = null;
    this.skipNext = false;
    this.pendingPenalty = null;
    this.pendingPower = null;
    this.unoWindow = null;
    this.quickStrikeFor = null;
    this.winnerId = null;
    this.turnCount = 0;
    this.logs = [];
    this.logSeq = 0;
    this.rev = 0;
    this.createdAt = this.now();
    this.lastEvent = null;
  }

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  touch() {
    this.rev += 1;
  }

  player(id) {
    return this.players.find((p) => p.id === id) || null;
  }

  opponentOf(id) {
    return this.players.find((p) => p.id !== id) || null;
  }

  topCard() {
    return this.discardPile[this.discardPile.length - 1] || null;
  }

  topFace() {
    return faceOf(this.topCard(), this.side);
  }

  log(text, meta = {}) {
    this.logSeq += 1;
    this.logs.push({ id: this.logSeq, at: this.now(), text, ...meta });
    if (this.logs.length > MAX_LOG) this.logs.shift();
  }

  emit(events, type, data = {}) {
    events.push({ type, ...data });
  }

  handOf(playerId) {
    return this.player(playerId)?.hand || [];
  }

  chooseAutoColor(playerId) {
    const p = this.player(playerId);
    if (!p) return this.activeColor || 'red';
    const counts = { red: 0, yellow: 0, green: 0, blue: 0 };
    for (const card of p.hand) {
      const face = faceOf(card, this.side);
      if (face?.color) counts[face.color] += 1;
    }
    let best = this.activeColor && counts[this.activeColor] ? this.activeColor : 'red';
    let bestCount = -1;
    for (const color of COLORS) {
      if (counts[color] > bestCount) {
        best = color;
        bestCount = counts[color];
      }
    }
    return best;
  }

  setConnected(playerId, connected) {
    const p = this.player(playerId);
    if (!p) return false;
    if (p.connected === connected) return false;
    p.connected = connected;
    this.touch();
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Setup / round lifecycle                                             */
  /* ------------------------------------------------------------------ */

  startRound() {
    const events = [];
    this.logs = [];
    this.removed = [];
    this.winnerId = null;
    this.pendingPenalty = null;
    this.pendingPower = null;
    this.unoWindow = null;
    this.quickStrikeFor = null;
    this.playedThisTurn = 0;
    this.forcedCardId = null;
    this.skipNext = false;
    this.turnDeadline = null;
    this.turnPlayerId = null;
    this.currentTurnSeconds = this.turnSeconds;

    const shuffled = shuffle(createDeck(), this.rng);
    const startIndex = shuffled.findIndex((card) => card.light.kind === 'number');
    const safeIndex = startIndex >= 0 ? startIndex : 0;
    const startCard = shuffled.splice(safeIndex, 1)[0];

    for (const p of this.players) p.hand = [];
    for (let round = 0; round < 6; round += 1) {
      for (const p of this.players) {
        const card = shuffled.pop();
        if (card) p.hand.push(card);
      }
    }

    this.drawPile = shuffled;
    this.discardPile = [startCard];
    this.side = 'light';
    this.activeColor = startCard.light.color;
    this.phase = 'dealing';
    this.log('The deck is shuffled. Six cards each.');
    this.emit(events, 'deal', {
      side: this.side,
      counts: this.players.map((p) => ({ playerId: p.id, count: p.hand.length })),
    });
    this.touch();
    return { ok: true, events };
  }

  startTurns() {
    if (this.phase !== 'dealing') return error('The round is not ready.');
    this.phase = 'playing';
    const events = [];
    let firstId;
    if (this.fixedFirstPlayerId && this.player(this.fixedFirstPlayerId)) {
      firstId = this.fixedFirstPlayerId;
    } else {
      firstId = this.players[this.rng(2)].id;
    }
    this.beginTurn(firstId);
    const first = this.player(firstId);
    this.log(`${first.name} goes first.`);
    this.emit(events, 'turn:change', {
      playerId: firstId,
      seconds: this.currentTurnSeconds,
      deadline: this.turnDeadline,
    });
    this.touch();
    return { ok: true, events };
  }

  beginTurn(playerId) {
    this.turnPlayerId = playerId;
    this.playedThisTurn = 0;
    this.forcedCardId = null;
    this.skipNext = false;
    this.turnCount += 1;
    this.currentTurnSeconds = this.consumeQuickStrike(playerId)
      ? QUICK_STRIKE_SECONDS
      : this.turnSeconds;
    this.turnDeadline = this.now() + this.currentTurnSeconds * 1000;
  }

  beginResponse(playerId) {
    this.turnPlayerId = playerId;
    this.playedThisTurn = 0;
    this.forcedCardId = null;
    this.skipNext = false;
    this.currentTurnSeconds = this.consumeQuickStrike(playerId)
      ? QUICK_STRIKE_SECONDS
      : this.turnSeconds;
    this.turnDeadline = this.now() + this.currentTurnSeconds * 1000;
  }

  consumeQuickStrike(playerId) {
    if (this.quickStrikeFor !== playerId) return false;
    this.quickStrikeFor = null;
    this.log(`Quick Strike! ${this.player(playerId).name} has only 5 seconds.`);
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Queries                                                             */
  /* ------------------------------------------------------------------ */

  legalCardIds(playerId) {
    if (this.phase !== 'playing') return [];
    if (this.pendingPenalty || this.pendingPower) return [];
    if (this.turnPlayerId !== playerId) return [];
    const p = this.player(playerId);
    if (!p) return [];
    if (this.forcedCardId) {
      return p.hand.some((c) => c.id === this.forcedCardId) ? [this.forcedCardId] : [];
    }
    const top = this.topFace();
    return p.hand
      .filter((card) => isPlayable(faceOf(card, this.side), top, this.activeColor))
      .map((card) => card.id);
  }

  penaltyCardIds(playerId) {
    if (this.phase !== 'playing' || !this.pendingPenalty) return [];
    if (this.pendingPenalty.responderId !== playerId) return [];
    const p = this.player(playerId);
    if (!p) return [];
    return p.hand.filter((card) => isPenalty(faceOf(card, this.side))).map((card) => card.id);
  }

  canPass(playerId) {
    return (
      this.phase === 'playing' &&
      this.turnPlayerId === playerId &&
      !this.pendingPenalty &&
      !this.pendingPower &&
      !this.forcedCardId &&
      this.playedThisTurn > 0
    );
  }

  canDraw(playerId) {
    return (
      this.phase === 'playing' &&
      this.turnPlayerId === playerId &&
      !this.pendingPenalty &&
      !this.pendingPower &&
      !this.forcedCardId &&
      this.playedThisTurn === 0 &&
      this.legalCardIds(playerId).length === 0
    );
  }

  powerActions(playerId) {
    const p = this.player(playerId);
    const none = {
      giraffe: false,
      snakeVenom: false,
      snakeQuick: false,
      camelRelease: false,
      raccoon: false,
    };
    if (!p || this.phase !== 'playing') return none;
    if (this.turnPlayerId !== playerId) return none;
    if (this.pendingPenalty || this.pendingPower || this.forcedCardId) return none;
    if (p.power.disabled) return none;
    const opp = this.opponentOf(playerId);
    if (!opp) return none;
    const base = p.power.charges > 0;
    return {
      giraffe:
        base &&
        p.animal === 'giraffe' &&
        opp.hand.length >= (p.power.charges >= 2 ? 2 : 1),
      snakeVenom:
        base && p.animal === 'snake' && !p.power.venomUsed,
      snakeQuick:
        base && p.animal === 'snake' && !p.power.quickUsed,
      camelRelease: p.animal === 'camel' && p.power.stored > 0,
      raccoon:
        base &&
        p.animal === 'raccoon' &&
        opp.hand.length >= 2 &&
        (p.power.uses === 0 || (p.power.uses === 1 && p.power.use2Unlocked)),
    };
  }

  powerSummary(p) {
    const meta = ANIMAL_META[p.animal];
    return {
      animal: p.animal,
      name: meta?.name || p.animal,
      power: meta?.power || '',
      charges: p.power.charges,
      maxCharges: meta?.maxCharges || 1,
      disabled: p.power.disabled,
      stored: p.power.stored,
      absorbed: p.power.absorbed,
      venomUsed: p.power.venomUsed,
      quickUsed: p.power.quickUsed,
      uses: p.power.uses,
      use2Unlocked: p.power.use2Unlocked,
      nextGiraffe:
        p.animal === 'giraffe'
          ? p.power.charges >= 2
            ? 'eat'
            : p.power.charges === 1
              ? 'inspect'
              : 'none'
          : null,
    };
  }

  /* ------------------------------------------------------------------ */
  /* UNO window                                                          */
  /* ------------------------------------------------------------------ */

  openUnoWindowIfNeeded(playerId, events) {
    const p = this.player(playerId);
    if (!p || p.hand.length !== 1) return;
    this.unoWindow = {
      playerId,
      deadline: this.now() + this.unoWindowMs,
      called: false,
      caught: false,
      calledAt: null,
    };
    this.log(`${p.name} is down to one card!`);
    this.emit(events, 'uno:window', {
      playerId,
      deadline: this.unoWindow.deadline,
    });
  }

  reconcileUnoWindow() {
    if (!this.unoWindow) return;
    const p = this.player(this.unoWindow.playerId);
    if (!p || p.hand.length !== 1) this.unoWindow = null;
  }

  callUno(playerId) {
    if (!this.unoWindow || this.unoWindow.playerId !== playerId) {
      return error('There is no call to make right now.');
    }
    if (this.unoWindow.caught) return error('You were already caught.');
    if (this.unoWindow.called) return error('You already called it.');
    this.unoWindow.called = true;
    this.unoWindow.calledAt = this.now();
    const p = this.player(playerId);
    this.log(`${p.name} called WILD! in time.`);
    this.touch();
    return {
      ok: true,
      events: [
        {
          type: 'uno:call',
          playerId,
          deadline: this.unoWindow.deadline,
        },
      ],
    };
  }

  catchUno(playerId) {
    if (!this.unoWindow || this.unoWindow.playerId === playerId) {
      return error('There is nothing to catch.');
    }
    if (this.unoWindow.caught) return error('Already caught.');
    if (this.unoWindow.called) return error('Too late — they called it.');
    const target = this.player(this.unoWindow.playerId);
    if (!target) return error('Player not found.');
    const catcher = this.player(playerId);
    this.unoWindow.caught = true;
    const events = [];
    this.drawCards(target, 2, events, 'uno penalty');
    this.log(`${catcher.name} caught ${target.name} — two cards drawn.`);
    this.emit(events, 'uno:catch', {
      catcherId: playerId,
      playerId: target.id,
      count: 2,
    });
    this.unoWindow = null;
    this.touch();
    return { ok: true, events };
  }

  /* ------------------------------------------------------------------ */
  /* Main turn actions                                                   */
  /* ------------------------------------------------------------------ */

  playCard(playerId, cardId, color = null) {
    if (this.phase !== 'playing') return error('The round is not in play.');
    if (this.pendingPenalty) return error('Resolve the incoming penalty first.');
    if (this.pendingPower) return error('Finish your animal power first.');
    if (this.turnPlayerId !== playerId) return error('It is not your turn.');
    const p = this.player(playerId);
    if (!p) return error('Player not found.');
    if (this.forcedCardId && this.forcedCardId !== cardId) {
      return error('Play the card you just drew.');
    }
    const index = p.hand.findIndex((c) => c.id === cardId);
    if (index < 0) return error('That card is not in your hand.');
    const card = p.hand[index];
    const face = faceOf(card, this.side);
    if (!face) return error('That card has no face.');
    const top = this.topFace();
    if (!isPlayable(face, top, this.activeColor)) {
      return error('That card does not match the pile.');
    }
    if (requiresColor(face) && !VALID_COLORS.has(color)) {
      return error('Choose a colour first.');
    }

    const events = [];
    const wasForced = this.forcedCardId === cardId;
    const previousColor = this.activeColor;
    p.hand.splice(index, 1);
    this.forcedCardId = null;
    this.playedThisTurn += 1;
    this.discardPile.push(card);
    this.activeColor = face.color || color;
    this.lastEvent = { type: 'play', playerId, cardId };

    this.emit(events, 'card:play', {
      playerId,
      cardId,
      face: publicFace(face),
      color: this.activeColor,
      side: this.side,
      chained: this.playedThisTurn > 1,
      forced: wasForced,
    });
    this.log(
      `${p.name} played ${cardLabel(face)}${this.playedThisTurn > 1 ? ' (chained)' : ''}.`,
    );

    if (face.kind === 'flip') {
      this.side = otherSide(this.side);
      this.activeColor = color;
      this.emit(events, 'flip', { playerId, side: this.side, color });
      this.log(`Everything flips to the ${this.side} side.`);
    }

    if (face.kind === 'reverse' || face.kind === 'skip' || face.kind === 'skipAll') {
      this.skipNext = true;
      const label =
        face.kind === 'reverse' ? 'Reverse' : face.kind === 'skipAll' ? 'Skip Everyone' : 'Skip';
      this.log(`${label}! ${p.name} will go again after passing.`);
    }

    if (this.checkWin(playerId, events)) {
      this.touch();
      return { ok: true, events };
    }

    this.openUnoWindowIfNeeded(playerId, events);

    if (isPenalty(face)) {
      this.startPenalty(playerId, card, face, color, previousColor, events);
      this.touch();
      return { ok: true, events };
    }

    if (wasForced) {
      this.endTurnAfterAction(playerId, events, 'The drawn card is played — turn ends.');
    }

    this.touch();
    return { ok: true, events };
  }

  startPenalty(attackerId, card, face, declaredColor, previousColor, events) {
    const value = penaltyValue(face);
    const responder = this.opponentOf(attackerId);
    this.pendingPenalty = {
      total: value,
      chain: [
        {
          playerId: attackerId,
          cardId: card.id,
          face: publicFace(face),
          value,
          color: this.activeColor,
        },
      ],
      responderId: responder.id,
      challenge: null,
      startedAt: this.now(),
    };
    if (face.kind === 'wild2') {
      this.pendingPenalty.challenge = this.makeChallengeInfo(
        attackerId,
        previousColor,
        declaredColor,
      );
    }
    this.beginResponse(responder.id);
    this.emit(events, 'penalty:start', {
      playerId: attackerId,
      responderId: responder.id,
      total: value,
      face: publicFace(face),
      challengeAvailable: Boolean(this.pendingPenalty.challenge),
      deadline: this.turnDeadline,
    });
    this.log(
      `${this.player(attackerId).name} played ${KIND_LABELS[face.kind]} — +${value} incoming.`,
    );
  }

  makeChallengeInfo(offenderId, previousColor, declaredColor) {
    const offender = this.player(offenderId);
    const matching = offender.hand.find((card) => {
      const face = faceOf(card, this.side);
      return face?.color && face.color === previousColor;
    });
    return {
      offenderId,
      previousColor,
      declaredColor,
      hadColorMatch: Boolean(matching),
      matchingCard: matching
        ? { id: matching.id, face: publicFace(faceOf(matching, this.side)) }
        : null,
    };
  }

  endTurnAfterAction(playerId, events, reason = '') {
    const goAgain = this.skipNext;
    if (reason) this.log(reason);
    if (goAgain) {
      this.beginTurn(playerId);
      this.log(`${this.player(playerId).name} goes again.`);
    } else {
      this.beginTurn(this.opponentOf(playerId).id);
    }
    this.emit(events, 'turn:change', {
      playerId: this.turnPlayerId,
      seconds: this.currentTurnSeconds,
      deadline: this.turnDeadline,
    });
  }

  pass(playerId) {
    if (this.phase !== 'playing') return error('The round is not in play.');
    if (this.pendingPenalty) return error('Resolve the incoming penalty first.');
    if (this.pendingPower) return error('Finish your animal power first.');
    if (this.turnPlayerId !== playerId) return error('It is not your turn.');
    if (!this.playedThisTurn) return error('Play a card before passing.');
    if (this.forcedCardId) return error('Play the card you just drew.');

    const events = [];
    const p = this.player(playerId);
    const goAgain = this.skipNext;
    this.log(`${p.name} passed.`);
    this.emit(events, 'turn:pass', { playerId, goAgain });
    if (goAgain) {
      this.beginTurn(playerId);
      this.log(`${p.name} goes again.`);
    } else {
      this.beginTurn(this.opponentOf(playerId).id);
    }
    this.emit(events, 'turn:change', {
      playerId: this.turnPlayerId,
      seconds: this.currentTurnSeconds,
      deadline: this.turnDeadline,
    });
    this.touch();
    return { ok: true, events };
  }

  drawCards(player, count, events, reason = 'draw') {
    const drawn = [];
    for (let i = 0; i < count; i += 1) {
      if (!this.drawPile.length) this.reshuffleDiscard();
      if (!this.drawPile.length) break;
      const card = this.drawPile.pop();
      player.hand.push(card);
      drawn.push(card);
    }
    this.emit(events, 'draw', {
      playerId: player.id,
      count: drawn.length,
      reason,
    });
    this.reconcileUnoWindow();
    return drawn;
  }

  reshuffleDiscard() {
    if (this.discardPile.length <= 1) return false;
    const top = this.discardPile[this.discardPile.length - 1];
    const rest = this.discardPile.slice(0, -1);
    this.drawPile = shuffle(rest, this.rng);
    this.discardPile = [top];
    this.log('The draw pile was empty — discards reshuffled.');
    return true;
  }

  draw(playerId) {
    if (this.phase !== 'playing') return error('The round is not in play.');
    if (this.pendingPenalty) return error('Resolve the incoming penalty first.');
    if (this.pendingPower) return error('Finish your animal power first.');
    if (this.turnPlayerId !== playerId) return error('It is not your turn.');
    if (this.forcedCardId) return error('Play the card you just drew.');
    if (this.playedThisTurn > 0) return error('Pass to end your turn.');
    if (this.legalCardIds(playerId).length > 0) {
      return error('You have a playable card — play it or chain it.');
    }

    const p = this.player(playerId);
    const events = [];
    const drawn = this.drawCards(p, 1, events, 'turn draw');
    if (!drawn.length) {
      this.log(`${p.name} tried to draw, but there are no cards left.`);
      this.beginTurn(this.opponentOf(playerId).id);
      this.emit(events, 'turn:change', {
        playerId: this.turnPlayerId,
        seconds: this.currentTurnSeconds,
        deadline: this.turnDeadline,
      });
      this.touch();
      return { ok: true, events };
    }

    const card = drawn[0];
    const face = faceOf(card, this.side);
    const playable = isPlayable(face, this.topFace(), this.activeColor);
    this.log(`${p.name} drew a card.`);
    if (playable) {
      this.forcedCardId = card.id;
      this.currentTurnSeconds = this.turnSeconds;
      this.turnDeadline = this.now() + this.currentTurnSeconds * 1000;
      this.log('It is playable — it must be played now.');
      this.emit(events, 'draw:playable', { playerId });
    } else {
      this.log('No play. The turn passes.');
      this.beginTurn(this.opponentOf(playerId).id);
      this.emit(events, 'turn:change', {
        playerId: this.turnPlayerId,
        seconds: this.currentTurnSeconds,
        deadline: this.turnDeadline,
      });
    }
    this.touch();
    return { ok: true, events };
  }

  /* ------------------------------------------------------------------ */
  /* Penalty response chain                                              */
  /* ------------------------------------------------------------------ */

  respondPenalty(playerId, action, payload = {}) {
    if (this.phase !== 'playing') return error('The round is not in play.');
    if (!this.pendingPenalty) return error('There is no penalty to answer.');
    if (this.pendingPenalty.responderId !== playerId) {
      return error('You are not the target of this penalty.');
    }
    const p = this.player(playerId);
    const opp = this.opponentOf(playerId);

    if (action === 'draw') {
      const total = this.pendingPenalty.total;
      const events = [];
      const drawn = this.drawCards(p, total, events, 'penalty');
      this.log(`${p.name} drew ${drawn.length} penalty card${drawn.length === 1 ? '' : 's'}.`);
      this.emit(events, 'penalty:resolve', {
        playerId,
        total,
        drawn: drawn.length,
        method: 'draw',
      });
      this.pendingPenalty = null;
      this.beginTurn(opp.id);
      this.emit(events, 'turn:change', {
        playerId: this.turnPlayerId,
        seconds: this.currentTurnSeconds,
        deadline: this.turnDeadline,
      });
      this.touch();
      return { ok: true, events };
    }

    if (action === 'stack') {
      const { cardId, color = null } = payload;
      const index = p.hand.findIndex((c) => c.id === cardId);
      if (index < 0) return error('That card is not in your hand.');
      const card = p.hand[index];
      const face = faceOf(card, this.side);
      if (!isPenalty(face)) return error('Only draw cards can be stacked.');
      if (requiresColor(face) && !VALID_COLORS.has(color)) {
        return error('Choose a colour first.');
      }
      const previousColor = this.activeColor;
      p.hand.splice(index, 1);
      this.discardPile.push(card);
      this.activeColor = face.color || color;
      const value = penaltyValue(face);
      const events = [];
      const challenge =
        face.kind === 'wild2' ? this.makeChallengeInfo(playerId, previousColor, color) : null;
      this.pendingPenalty.total += value;
      this.pendingPenalty.chain.push({
        playerId,
        cardId: card.id,
        face: publicFace(face),
        value,
        color: this.activeColor,
      });
      this.pendingPenalty.challenge = challenge;
      this.pendingPenalty.responderId = opp.id;
      this.emit(events, 'card:play', {
        playerId,
        cardId,
        face: publicFace(face),
        color: this.activeColor,
        side: this.side,
        chained: true,
        forced: false,
        stacked: true,
      });
      this.log(`${p.name} stacked ${KIND_LABELS[face.kind]} — total +${this.pendingPenalty.total}.`);
      this.emit(events, 'penalty:stack', {
        playerId,
        total: this.pendingPenalty.total,
        value,
        face: publicFace(face),
      });

      if (this.checkWin(playerId, events)) {
        this.touch();
        return { ok: true, events };
      }
      this.openUnoWindowIfNeeded(playerId, events);
      this.beginResponse(opp.id);
      this.emit(events, 'turn:change', {
        playerId: this.turnPlayerId,
        seconds: this.currentTurnSeconds,
        deadline: this.turnDeadline,
      });
      this.touch();
      return { ok: true, events };
    }

    if (action === 'absorb') {
      if (p.animal !== 'camel') return error('Only the Camel can absorb.');
      if (p.power.disabled) return error('Your animal power is disabled.');
      if (p.power.charges <= 0) return error('Absorb has already been used.');
      const total = this.pendingPenalty.total;
      p.power.charges = 0;
      p.power.stored = total;
      p.power.absorbed = true;
      this.pendingPenalty = null;
      const events = [];
      this.emit(events, 'power:camel:absorb', { playerId, total });
      this.log(`${p.name}'s camel absorbed +${total} and loses this turn.`);
      this.beginTurn(opp.id);
      this.emit(events, 'turn:change', {
        playerId: this.turnPlayerId,
        seconds: this.currentTurnSeconds,
        deadline: this.turnDeadline,
      });
      this.touch();
      return { ok: true, events };
    }

    if (action === 'challenge') {
      const challenge = this.pendingPenalty.challenge;
      if (!challenge) return error('There is no Wild Draw Two to challenge.');
      const events = [];
      const total = this.pendingPenalty.total;
      if (challenge.hadColorMatch) {
        const revealed = challenge.matchingCard;
        this.pendingPenalty = null;
        this.drawCards(this.player(challenge.offenderId), 4, events, 'challenge penalty');
        this.log(
          `Challenge successful! ${this.player(challenge.offenderId).name} held ${challenge.previousColor} and draws 4.`,
        );
        this.emit(events, 'challenge', {
          success: true,
          challengerId: playerId,
          offenderId: challenge.offenderId,
          previousColor: challenge.previousColor,
          revealedCard: revealed?.face || null,
        });
        this.beginTurn(playerId);
        this.emit(events, 'turn:change', {
          playerId: this.turnPlayerId,
          seconds: this.currentTurnSeconds,
          deadline: this.turnDeadline,
        });
      } else {
        this.pendingPenalty = null;
        const drawn = this.drawCards(p, total + 2, events, 'challenge loss');
        this.log(
          `Challenge failed — ${p.name} draws ${drawn.length} (stack + 2 challenge penalty).`,
        );
        this.emit(events, 'challenge', {
          success: false,
          challengerId: playerId,
          offenderId: challenge.offenderId,
          previousColor: challenge.previousColor,
          revealedCard: null,
        });
        this.beginTurn(opp.id);
        this.emit(events, 'turn:change', {
          playerId: this.turnPlayerId,
          seconds: this.currentTurnSeconds,
          deadline: this.turnDeadline,
        });
      }
      this.touch();
      return { ok: true, events };
    }

    return error('Unknown penalty response.');
  }

  /* ------------------------------------------------------------------ */
  /* Animal powers                                                       */
  /* ------------------------------------------------------------------ */

  activatePower(playerId, power, payload = {}) {
    if (this.phase !== 'playing') return error('The round is not in play.');
    if (this.pendingPenalty) return error('Resolve the incoming penalty first.');
    if (this.pendingPower) return error('Finish your current power first.');
    if (this.turnPlayerId !== playerId) return error('It is not your turn.');
    if (this.forcedCardId) return error('Play the card you just drew.');
    const p = this.player(playerId);
    const opp = this.opponentOf(playerId);
    if (!p || !opp) return error('Player not found.');
    if (p.power.disabled) return error('Your animal power is disabled.');

    if (power === 'giraffe') {
      if (p.animal !== 'giraffe') return error('You are not the Giraffe.');
      if (p.power.charges <= 0) return error('No power charges left.');
      const stage = p.power.charges >= 2 ? 'eat' : 'inspect';
      if (stage === 'eat' && opp.hand.length < 2) {
        return error('The rival needs at least 2 cards to eat one.');
      }
      if (stage === 'inspect' && opp.hand.length < 1) {
        return error('There is nothing to inspect.');
      }
      p.power.charges -= 1;
      const deadline = this.now() + POWER_WINDOW_MS;
      this.pendingPower = {
        type: 'giraffe',
        ownerId: playerId,
        stage,
        deadline,
      };
      this.turnDeadline = Math.max(this.turnDeadline || 0, deadline);
      this.touch();
      return {
        ok: true,
        events: [
          {
            type: 'power:giraffe',
            playerId,
            stage,
            deadline,
          },
        ],
      };
    }

    if (power === 'venom') {
      if (p.animal !== 'snake') return error('You are not the Snake.');
      if (p.power.charges <= 0) return error('No power charges left.');
      if (p.power.venomUsed) return error('Venom Bite has already been used.');
      p.power.charges -= 1;
      p.power.venomUsed = true;
      const outcome = this.rng(2) === 0 ? 'disable' : 'burn';
      let burned = false;
      if (outcome === 'disable') {
        opp.power.disabled = true;
        this.log(`${p.name}'s venom disabled ${opp.name}'s animal power!`);
      } else {
        burned = this.burnPowerCharge(opp);
        if (burned) {
          this.log(`${p.name}'s venom burned one of ${opp.name}'s power charges!`);
        } else {
          this.log(`${p.name}'s venom found nothing to burn.`);
        }
      }
      this.touch();
      return {
        ok: true,
        events: [
          {
            type: 'power:snake:venom',
            playerId,
            targetId: opp.id,
            outcome,
            burned,
            deadline: this.now(),
          },
        ],
      };
    }

    if (power === 'quick') {
      if (p.animal !== 'snake') return error('You are not the Snake.');
      if (p.power.charges <= 0) return error('No power charges left.');
      if (p.power.quickUsed) return error('Quick Strike has already been used.');
      p.power.charges -= 1;
      p.power.quickUsed = true;
      this.quickStrikeFor = opp.id;
      this.log(`${p.name} set a Quick Strike — ${opp.name}'s next turn is 5 seconds.`);
      this.touch();
      return {
        ok: true,
        events: [
          {
            type: 'power:snake:quick',
            playerId,
            targetId: opp.id,
          },
        ],
      };
    }

    if (power === 'release') {
      if (p.animal !== 'camel') return error('You are not the Camel.');
      if (p.power.stored <= 0) return error('Nothing stored to release.');
      const amount = Math.max(3, p.power.stored);
      const events = [];
      p.power.stored = 0;
      const drawn = this.drawCards(opp, amount, events, 'camel release');
      this.emit(events, 'power:camel:release', {
        playerId,
        targetId: opp.id,
        amount,
        drawn: drawn.length,
      });
      this.log(`${p.name}'s camel released ${drawn.length} cards at ${opp.name}!`);
      this.beginTurn(opp.id);
      this.emit(events, 'turn:change', {
        playerId: this.turnPlayerId,
        seconds: this.currentTurnSeconds,
        deadline: this.turnDeadline,
      });
      this.touch();
      return { ok: true, events };
    }

    if (power === 'raccoon') {
      if (p.animal !== 'raccoon') return error('You are not the Raccoon.');
      if (p.power.charges <= 0) return error('No power charges left.');
      if (p.power.uses === 1 && !p.power.use2Unlocked) {
        return error('Pickpocket use 2 was forfeited.');
      }
      if (p.power.uses >= 2) return error('Pickpocket is used up.');
      if (opp.hand.length < 2) return error('The rival needs at least 2 cards.');
      const use = p.power.uses === 0 ? 1 : 2;
      const stolen = [];
      for (let i = 0; i < 2; i += 1) {
        const index = this.rng(opp.hand.length);
        stolen.push(opp.hand.splice(index, 1)[0]);
      }
      p.power.charges -= 1;
      const deadline = this.now() + POWER_WINDOW_MS + 5000;
      this.pendingPower = {
        type: 'raccoon',
        ownerId: playerId,
        stage: 'return',
        use,
        stolen,
        deadline,
      };
      this.turnDeadline = Math.max(this.turnDeadline || 0, deadline);
      this.touch();
      return {
        ok: true,
        events: [
          {
            type: 'power:raccoon',
            playerId,
            targetId: opp.id,
            use,
            deadline,
          },
        ],
      };
    }

    return error('Unknown animal power.');
  }

  burnPowerCharge(target) {
    const power = target.power;
    if (power.disabled) return false;
    if (target.animal === 'snake') {
      const available = [];
      if (!power.venomUsed) available.push('venomUsed');
      if (!power.quickUsed) available.push('quickUsed');
      if (!available.length) return false;
      const pick = available[this.rng(available.length)];
      power[pick] = true;
      power.charges = Math.max(0, power.charges - 1);
      return true;
    }
    if (target.animal === 'raccoon') {
      if (power.charges <= 0) return false;
      power.charges -= 1;
      if (power.charges <= 0) power.use2Unlocked = false;
      return true;
    }
    if (target.animal === 'camel') {
      if (power.charges <= 0) return false;
      power.charges = 0;
      return true;
    }
    if (target.animal === 'giraffe') {
      if (power.charges <= 0) return false;
      power.charges -= 1;
      return true;
    }
    return false;
  }

  resolveGiraffe(playerId, cardId = null) {
    if (!this.pendingPower || this.pendingPower.type !== 'giraffe') {
      return error('The giraffe is not active.');
    }
    if (this.pendingPower.ownerId !== playerId) return error('Not your giraffe.');
    const owner = this.player(playerId);
    const opp = this.opponentOf(playerId);
    const events = [];
    if (this.pendingPower.stage === 'inspect') {
      this.log(`${owner.name}'s giraffe inspected ${opp.name}'s hand.`);
      this.emit(events, 'power:giraffe:inspect', { playerId });
      this.pendingPower = null;
      this.touch();
      return { ok: true, events };
    }

    let index = opp.hand.findIndex((c) => c.id === cardId);
    if (index < 0) index = this.rng(opp.hand.length);
    if (index < 0 || !opp.hand.length) {
      this.pendingPower = null;
      this.touch();
      return { ok: true, events };
    }
    const [eaten] = opp.hand.splice(index, 1);
    const face = faceOf(eaten, this.side);
    this.removed.push(eaten);
    this.log(`${owner.name}'s giraffe ate ${cardLabel(face)} from ${opp.name}'s hand!`);
    this.emit(events, 'power:giraffe:eat', {
      playerId,
      targetId: opp.id,
      cardId: eaten.id,
      face: publicFace(face),
    });
    this.pendingPower = null;
    this.reconcileUnoWindow();
    this.touch();
    return { ok: true, events };
  }

  resolveRaccoon(playerId, mode, payload = {}) {
    if (!this.pendingPower || this.pendingPower.type !== 'raccoon') {
      return error('The raccoon is not active.');
    }
    if (this.pendingPower.ownerId !== playerId) return error('Not your raccoon.');
    const owner = this.player(playerId);
    const opp = this.opponentOf(playerId);
    const pending = this.pendingPower;
    const stolen = pending.stolen.slice();
    const ownIds = Array.isArray(payload.ownCardIds) ? payload.ownCardIds : [];
    const returnStolenId = payload.returnStolenId || null;

    if (mode === 'returnBoth') {
      opp.hand.push(...stolen);
    } else if (mode === 'keepOne') {
      const returned = stolen.find((c) => c.id === returnStolenId);
      if (!returned) return error('Choose which stolen card to return.');
      const ownIndex = owner.hand.findIndex((c) => c.id === ownIds[0]);
      if (ownIndex < 0) return error('Choose one of your own cards to send back.');
      const [ownCard] = owner.hand.splice(ownIndex, 1);
      const kept = stolen.filter((c) => c.id !== returned.id);
      opp.hand.push(returned, ownCard);
      owner.hand.push(...kept);
    } else if (mode === 'keepBoth') {
      const unique = [...new Set(ownIds)];
      if (unique.length !== 2) return error('Choose two of your own cards to send back.');
      const ownCards = [];
      for (const id of unique) {
        const idx = owner.hand.findIndex((c) => c.id === id);
        if (idx < 0) return error('That card is not in your hand.');
        ownCards.push(owner.hand.splice(idx, 1)[0]);
      }
      opp.hand.push(...ownCards);
      owner.hand.push(...stolen);
    } else {
      return error('Choose how to return the stolen cards.');
    }

    const use = pending.use;
    owner.power.uses = use;
    if (use === 1) {
      if (mode === 'returnBoth') {
        owner.power.use2Unlocked = true;
        owner.power.charges = 1;
        this.log(`${owner.name} returned both cards — Pickpocket use 2 unlocked.`);
      } else {
        owner.power.use2Unlocked = false;
        owner.power.charges = 0;
        this.log(`${owner.name} kept a stolen card — Pickpocket use 2 forfeited.`);
      }
    } else {
      owner.power.use2Unlocked = false;
      owner.power.charges = 0;
      this.log(`${owner.name} used the final Pickpocket.`);
    }

    this.pendingPower = null;
    this.reconcileUnoWindow();
    const events = [];
    this.emit(events, 'power:raccoon:resolve', {
      playerId,
      use,
      mode,
      unlocked: owner.power.use2Unlocked,
      handCount: owner.hand.length,
    });
    this.touch();
    return { ok: true, events };
  }

  /* ------------------------------------------------------------------ */
  /* Timeouts / automatic play                                           */
  /* ------------------------------------------------------------------ */

  autoColor(playerId) {
    return this.chooseAutoColor(playerId);
  }

  autoPlayForced(playerId) {
    const p = this.player(playerId);
    if (!p || !this.forcedCardId) return null;
    const card = p.hand.find((c) => c.id === this.forcedCardId);
    if (!card) return null;
    const face = faceOf(card, this.side);
    const color = requiresColor(face) ? this.autoColor(playerId) : null;
    return this.playCard(playerId, card.id, color);
  }

  timeoutTurn() {
    if (this.phase !== 'playing') return { changed: false, events: [] };
    if (this.pendingPower || this.pendingPenalty) return { changed: false, events: [] };
    if (!this.turnPlayerId || !this.turnDeadline) return { changed: false, events: [] };
    const playerId = this.turnPlayerId;
    const p = this.player(playerId);
    this.log(`Time's up for ${p.name}.`);
    if (this.forcedCardId) {
      const result = this.autoPlayForced(playerId);
      return { changed: true, events: result?.events || [] };
    }
    if (this.playedThisTurn > 0) {
      const result = this.pass(playerId);
      return { changed: true, events: result.events || [] };
    }
    const events = [];
    if (this.legalCardIds(playerId).length > 0) {
      this.drawCards(p, 1, events, 'timeout');
      this.log(`${p.name} drew a card and the turn passes.`);
      this.beginTurn(this.opponentOf(playerId).id);
      this.emit(events, 'turn:change', {
        playerId: this.turnPlayerId,
        seconds: this.currentTurnSeconds,
        deadline: this.turnDeadline,
      });
      this.touch();
      return { changed: true, events };
    }
    const drawn = this.drawCards(p, 1, events, 'timeout');
    if (drawn.length) {
      const face = faceOf(drawn[0], this.side);
      if (isPlayable(face, this.topFace(), this.activeColor)) {
        this.forcedCardId = drawn[0].id;
        const result = this.autoPlayForced(playerId);
        return { changed: true, events: [...events, ...(result?.events || [])] };
      }
    }
    this.log(`${p.name} could not play. The turn passes.`);
    this.beginTurn(this.opponentOf(playerId).id);
    this.emit(events, 'turn:change', {
      playerId: this.turnPlayerId,
      seconds: this.currentTurnSeconds,
      deadline: this.turnDeadline,
    });
    this.touch();
    return { changed: true, events };
  }

  tick(now = this.now()) {
    if (this.phase !== 'playing') return { changed: false, events: [] };

    if (this.unoWindow && now >= this.unoWindow.deadline) {
      this.unoWindow = null;
      this.touch();
      return { changed: true, events: [{ type: 'uno:expire' }] };
    }

    if (this.pendingPower && now >= this.pendingPower.deadline) {
      const ownerId = this.pendingPower.ownerId;
      let result;
      if (this.pendingPower.type === 'giraffe') {
        if (this.pendingPower.stage === 'eat') {
          const opp = this.opponentOf(ownerId);
          const cardId = opp.hand.length
            ? opp.hand[this.rng(opp.hand.length)].id
            : null;
          result = this.resolveGiraffe(ownerId, cardId);
        } else {
          result = this.resolveGiraffe(ownerId);
        }
      } else {
        result = this.resolveRaccoon(ownerId, 'returnBoth');
      }
      this.log('The power window timed out.');
      return { changed: true, events: result.events || [] };
    }

    if (this.pendingPenalty && this.turnDeadline && now >= this.turnDeadline) {
      const result = this.respondPenalty(this.pendingPenalty.responderId, 'draw');
      return { changed: true, events: result.events || [] };
    }

    if (this.turnDeadline && now >= this.turnDeadline) {
      return this.timeoutTurn();
    }

    return { changed: false, events: [] };
  }

  /* ------------------------------------------------------------------ */
  /* Win / forfeit                                                       */
  /* ------------------------------------------------------------------ */

  checkWin(playerId, events) {
    const p = this.player(playerId);
    if (!p || p.hand.length !== 0) return false;
    this.phase = 'gameover';
    this.winnerId = playerId;
    this.turnDeadline = null;
    this.pendingPenalty = null;
    this.pendingPower = null;
    this.unoWindow = null;
    this.quickStrikeFor = null;
    this.log(`${p.name} emptied their hand and wins!`);
    this.emit(events, 'win', { winnerId: playerId });
    return true;
  }

  forfeit(playerId, reason = 'left the match') {
    if (this.phase === 'gameover') return { ok: false, error: 'The match is already over.' };
    const other = this.opponentOf(playerId);
    if (!other) return error('Player not found.');
    this.phase = 'gameover';
    this.winnerId = other.id;
    this.turnDeadline = null;
    this.pendingPenalty = null;
    this.pendingPower = null;
    this.unoWindow = null;
    this.quickStrikeFor = null;
    this.log(`${this.player(playerId).name} ${reason}. ${other.name} wins.`);
    this.touch();
    return { ok: true, events: [{ type: 'win', winnerId: other.id, reason: 'forfeit' }] };
  }

  /* ------------------------------------------------------------------ */
  /* Client view — the only serialisable state                           */
  /* ------------------------------------------------------------------ */

  getView(viewerId) {
    const viewer = this.player(viewerId);
    const opponent = viewer ? this.opponentOf(viewerId) : null;
    const topFace = this.topFace();
    const playable = this.legalCardIds(viewerId);
    const stackable = this.penaltyCardIds(viewerId);
    const actions = this.powerActions(viewerId);
    const uno = this.unoWindow;
    const unoPlayer = uno ? this.player(uno.playerId) : null;

    let pendingPenalty = null;
    if (this.pendingPenalty) {
      const pp = this.pendingPenalty;
      pendingPenalty = {
        total: pp.total,
        chain: pp.chain.map((entry) => ({
          playerId: entry.playerId,
          face: entry.face,
          value: entry.value,
          color: entry.color,
        })),
        responderId: pp.responderId,
        isYourResponse: pp.responderId === viewerId,
        stackableIds: stackable,
        challengeAvailable: Boolean(pp.challenge) && pp.responderId === viewerId,
        challengePreviousColor: pp.challenge?.previousColor || null,
        canAbsorb:
          pp.responderId === viewerId &&
          viewer?.animal === 'camel' &&
          !viewer.power.disabled &&
          viewer.power.charges > 0,
        canDraw: pp.responderId === viewerId,
        deadline: this.turnDeadline,
      };
    }

    let pendingPower = null;
    if (this.pendingPower) {
      const pp = this.pendingPower;
      const isYours = pp.ownerId === viewerId;
      const owner = this.player(pp.ownerId);
      const target = this.opponentOf(pp.ownerId);
      if (pp.type === 'giraffe') {
        pendingPower = {
          type: 'giraffe',
          ownerId: pp.ownerId,
          ownerName: owner?.name || 'Rival',
          targetName: target?.name || 'Rival',
          stage: pp.stage,
          isYours,
          deadline: pp.deadline,
          cards:
            isYours && target
              ? target.hand.map((card) => ({
                  id: card.id,
                  face: publicFace(faceOf(card, this.side)),
                }))
              : null,
        };
      } else {
        pendingPower = {
          type: 'raccoon',
          ownerId: pp.ownerId,
          ownerName: owner?.name || 'Rival',
          targetName: target?.name || 'Rival',
          stage: pp.stage,
          use: pp.use,
          isYours,
          deadline: pp.deadline,
          stolen:
            isYours && viewer
              ? pp.stolen.map((card) => ({
                  id: card.id,
                  face: publicFace(faceOf(card, this.side)),
                }))
              : null,
          options:
            isYours && viewer
              ? {
                  canReturnBoth: true,
                  canKeepOne: viewer.hand.length >= 1,
                  canKeepBoth: viewer.hand.length >= 2,
                }
              : null,
        };
      }
    }

    return {
      mode: this.mode,
      phase: this.phase,
      side: this.side,
      activeColor: this.activeColor,
      topFace: publicFace(topFace),
      discardCount: this.discardPile.length,
      drawCount: this.drawPile.length,
      removed: this.removed.map((card) => publicFace(faceOf(card, this.side))),
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        animal: p.animal,
        handCount: p.hand.length,
        connected: p.connected,
        isYou: p.id === viewerId,
        power: this.powerSummary(p),
      })),
      you: viewer
        ? {
            id: viewer.id,
            name: viewer.name,
            animal: viewer.animal,
            hand: viewer.hand.map((card) => ({
              id: card.id,
              face: publicFace(faceOf(card, this.side)),
            })),
            playableIds: playable,
            power: this.powerSummary(viewer),
            powerActions: actions,
            forcedCardId: this.turnPlayerId === viewerId ? this.forcedCardId : null,
          }
        : null,
      turn: {
        playerId: this.turnPlayerId,
        isYourTurn: this.turnPlayerId === viewerId,
        deadline: this.turnDeadline,
        seconds: this.currentTurnSeconds,
        playedThisTurn: this.playedThisTurn,
        canPass: this.canPass(viewerId),
        canDraw: this.canDraw(viewerId),
        quickStrike: this.quickStrikeFor === viewerId,
      },
      pendingPenalty,
      pendingPower,
      uno: uno
        ? {
            playerId: uno.playerId,
            playerName: unoPlayer?.name || 'Rival',
            isYou: uno.playerId === viewerId,
            canCall: uno.playerId === viewerId && !uno.called && !uno.caught,
            canCatch: uno.playerId !== viewerId && !uno.called && !uno.caught,
            deadline: uno.deadline,
            called: uno.called,
            caught: uno.caught,
          }
        : null,
      winnerId: this.winnerId,
      youWon: Boolean(viewer && this.winnerId === viewer.id),
      logs: this.logs.slice(-24),
      serverTime: this.now(),
      rev: this.rev,
    };
  }
}
