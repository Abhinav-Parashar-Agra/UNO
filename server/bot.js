import { faceOf, isPenalty, penaltyValue, requiresColor } from './engine/cards.js';

const POWER_KINDS = {
  wild: 110,
  flip: 100,
  wild2: 95,
  wildColor: 90,
  draw5: 80,
  skipAll: 65,
  skip: 60,
  reverse: 55,
  draw1: 50,
  number: 0,
};

function valueOfFace(face) {
  if (!face) return 0;
  if (face.kind === 'number') return face.value || 0;
  return POWER_KINDS[face.kind] || 40;
}

function countColors(hand, side) {
  const counts = { red: 0, yellow: 0, green: 0, blue: 0 };
  for (const card of hand) {
    const face = faceOf(card, side);
    if (face?.color) counts[face.color] += 1;
  }
  return counts;
}

function chooseColor(match, playerId) {
  const p = match.player(playerId);
  if (!p) return match.activeColor || 'red';
  const counts = countColors(p.hand, match.side);
  const active = match.activeColor;
  let best = active && counts[active] ? active : 'red';
  let bestCount = -1;
  for (const color of ['red', 'yellow', 'green', 'blue']) {
    if (counts[color] > bestCount) {
      best = color;
      bestCount = counts[color];
    }
  }
  return best;
}

function chooseCard(match, botId, ids, { chaining = false } = {}) {
  const bot = match.player(botId);
  const opp = match.opponentOf(botId);
  if (!bot || !opp) return null;
  const colorCounts = countColors(bot.hand, match.side);
  const candidates = [];

  for (const id of ids) {
    const card = bot.hand.find((c) => c.id === id);
    if (!card) continue;
    const face = faceOf(card, match.side);
    if (!face) continue;
    let score = (match.rng(100) / 100) * 3;
    const lastCard = bot.hand.length === 1;
    if (lastCard) score += 1000;

    if (face.kind === 'number') {
      score += 10 + (face.value || 0) / 10;
    } else if (face.kind === 'draw1' || face.kind === 'draw5' || face.kind === 'wild2' || face.kind === 'wildColor') {
      score += opp.hand.length <= 2 ? 65 : 18;
      if (isPenalty(face)) score += penaltyValue(face);
    } else if (face.kind === 'skip' || face.kind === 'skipAll' || face.kind === 'reverse') {
      score += opp.hand.length <= 2 ? 48 : 14;
    } else if (face.kind === 'flip') {
      score += 6;
    } else if (face.kind === 'wild') {
      score += 2;
    }

    if (face.color) score += (colorCounts[face.color] || 0) * 3;
    if (requiresColor(face)) score -= ids.length > 1 ? 16 : 0;
    if (chaining && isPenalty(face)) score -= 30;
    if (chaining && face.kind === 'flip') score -= 4;
    if (opp.hand.length === 1 && isPenalty(face)) score += 25;
    if (opp.hand.length === 1 && (face.kind === 'skip' || face.kind === 'skipAll')) score += 15;
    if (bot.hand.length === 2 && (face.kind === 'skip' || face.kind === 'skipAll')) score += 8;

    candidates.push({ card, face, score });
  }

  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

function choosePenaltyCard(match, botId, ids) {
  const bot = match.player(botId);
  if (!bot) return null;
  const cards = ids
    .map((id) => bot.hand.find((c) => c.id === id))
    .filter(Boolean)
    .map((card) => ({ card, face: faceOf(card, match.side) }))
    .sort((a, b) => penaltyValue(b.face) - penaltyValue(a.face));
  return cards[0] || null;
}

function choosePower(match, botId, memory) {
  const bot = match.player(botId);
  const opp = match.opponentOf(botId);
  if (!bot || !opp) return null;
  if (memory.poweredTurn === match.turnCount) return null;
  const actions = match.powerActions(botId);
  const roll = (n) => match.rng(100) < n;

  if (actions.camelRelease) {
    memory.poweredTurn = match.turnCount;
    return match.activatePower(botId, 'release');
  }

  if (bot.animal === 'snake') {
    if (actions.snakeVenom && roll(86)) {
      memory.poweredTurn = match.turnCount;
      return match.activatePower(botId, 'venom');
    }
    if (actions.snakeQuick && opp.hand.length >= 3 && roll(48)) {
      memory.poweredTurn = match.turnCount;
      return match.activatePower(botId, 'quick');
    }
    return null;
  }

  if (bot.animal === 'giraffe') {
    if (actions.giraffe && opp.hand.length >= 2 && roll(bot.power.charges >= 2 ? 68 : 38)) {
      memory.poweredTurn = match.turnCount;
      return match.activatePower(botId, 'giraffe');
    }
    return null;
  }

  if (bot.animal === 'raccoon') {
    if (actions.raccoon && opp.hand.length >= 2 && roll(72)) {
      memory.poweredTurn = match.turnCount;
      return match.activatePower(botId, 'raccoon');
    }
    return null;
  }

  return null;
}

function resolveRaccoonBot(match, botId) {
  const view = match.getView(botId);
  const bot = match.player(botId);
  const pending = view.pendingPower;
  if (!pending || !pending.isYours || !bot) return null;
  if (pending.use === 1) {
    // Pure peek now; unlocks the much stronger second use.
    return match.resolveRaccoon(botId, 'returnBoth');
  }
  const own = bot.hand
    .map((card) => ({ id: card.id, face: faceOf(card, match.side) }))
    .sort((a, b) => valueOfFace(a.face) - valueOfFace(b.face));
  if (own.length >= 2) {
    return match.resolveRaccoon(botId, 'keepBoth', {
      ownCardIds: own.slice(0, 2).map((c) => c.id),
    });
  }
  if (own.length === 1 && pending.stolen?.length) {
    const stolen = pending.stolen
      .slice()
      .sort((a, b) => valueOfFace(a.face) - valueOfFace(b.face));
    return match.resolveRaccoon(botId, 'keepOne', {
      returnStolenId: stolen[0].id,
      ownCardIds: [own[0].id],
    });
  }
  return match.resolveRaccoon(botId, 'returnBoth');
}

/**
 * Runs exactly one bot decision. Returns an engine result, or null when the
 * bot is waiting. The room controls pacing via botNextAt.
 */
export function botTick(match, botId, memory, now = Date.now()) {
  if (!match || match.phase !== 'playing') return null;
  const bot = match.player(botId);
  const opp = match.opponentOf(botId);
  if (!bot || !opp) return null;
  if (!memory || typeof memory !== 'object') memory = {};

  /* UNO window ------------------------------------------------------- */
  if (match.unoWindow) {
    const window = match.unoWindow;
    if (memory.unoDeadline !== window.deadline) {
      memory.unoDeadline = window.deadline;
      memory.catchUno = match.rng(100) < 72;
      memory.callAt = now + 300 + match.rng(500);
      memory.catchAt = now + 450 + match.rng(1300);
    }
    if (window.playerId === botId && !window.called && !window.caught) {
      if (now < memory.callAt) return null;
      return match.callUno(botId);
    }
    if (window.playerId !== botId && !window.called && !window.caught) {
      if (!memory.catchUno || now < memory.catchAt) return null;
      return match.catchUno(botId);
    }
  }

  /* Pending animal power --------------------------------------------- */
  if (match.pendingPower) {
    if (match.pendingPower.ownerId !== botId) return null;
    if (match.pendingPower.type === 'giraffe') {
      if (match.pendingPower.stage === 'inspect') return match.resolveGiraffe(botId);
      const view = match.getView(botId);
      const cards = view.pendingPower?.cards || [];
      if (!cards.length) return match.resolveGiraffe(botId);
      const sorted = cards
        .slice()
        .sort((a, b) => valueOfFace(b.face) - valueOfFace(a.face));
      return match.resolveGiraffe(botId, sorted[0].id);
    }
    if (match.pendingPower.type === 'raccoon') {
      return resolveRaccoonBot(match, botId);
    }
  }

  /* Penalty response -------------------------------------------------- */
  if (match.pendingPenalty) {
    if (match.pendingPenalty.responderId !== botId) return null;
    const total = match.pendingPenalty.total;
    const canAbsorb =
      bot.animal === 'camel' && !bot.power.disabled && bot.power.charges > 0;
    if (canAbsorb && (total >= 4 || (total >= 2 && match.rng(100) < 58) || match.rng(100) < 8)) {
      return match.respondPenalty(botId, 'absorb');
    }
    if (match.pendingPenalty.challenge && match.rng(100) < 18) {
      return match.respondPenalty(botId, 'challenge');
    }
    const ids = match.penaltyCardIds(botId);
    if (ids.length) {
      const shouldStack = bot.hand.length === 1 || match.rng(100) < 78;
      if (shouldStack) {
        const picked = choosePenaltyCard(match, botId, ids);
        if (picked) {
          const color = requiresColor(picked.face) ? chooseColor(match, botId) : null;
          return match.respondPenalty(botId, 'stack', {
            cardId: picked.card.id,
            color,
          });
        }
      }
    }
    return match.respondPenalty(botId, 'draw');
  }

  /* Normal turn ------------------------------------------------------- */
  if (match.turnPlayerId !== botId) return null;

  if (match.forcedCardId) {
    const card = bot.hand.find((c) => c.id === match.forcedCardId);
    if (!card) return match.draw(botId);
    const face = faceOf(card, match.side);
    const color = requiresColor(face) ? chooseColor(match, botId) : null;
    return match.playCard(botId, card.id, color);
  }

  const legal = match.legalCardIds(botId);
  if (!legal.length) {
    if (match.canDraw(botId)) return match.draw(botId);
    if (match.canPass(botId)) return match.pass(botId);
    return null;
  }

  if (bot.hand.length === 1) {
    const picked = chooseCard(match, botId, legal);
    if (picked) {
      const color = requiresColor(picked.face) ? chooseColor(match, botId) : null;
      return match.playCard(botId, picked.card.id, color);
    }
  }

  if (match.playedThisTurn === 0) {
    const power = choosePower(match, botId, memory);
    if (power) return power;
  }

  if (match.playedThisTurn > 0) {
    if (match.rng(100) < 82) {
      const picked = chooseCard(match, botId, legal, { chaining: true });
      if (picked) {
        const color = requiresColor(picked.face) ? chooseColor(match, botId) : null;
        return match.playCard(botId, picked.card.id, color);
      }
    }
    return match.pass(botId);
  }

  const picked = chooseCard(match, botId, legal);
  if (!picked) return null;
  const color = requiresColor(picked.face) ? chooseColor(match, botId) : null;
  return match.playCard(botId, picked.card.id, color);
}

export function describeBotAction(result) {
  if (!result) return 'wait';
  if (!result.ok) return `error: ${result.error}`;
  return (result.events || []).map((e) => e.type).join(',') || 'ok';
}
