import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from './match.js';
import { createDeck } from './cards.js';
import { seededRng } from './rng.js';

let serial = 0;
function makeCard(light, dark = light) {
  serial += 1;
  return { id: `t${serial}`, light, dark };
}
const num = (color, value) => makeCard({ kind: 'number', color, value });
const action = (kind, color = null) => makeCard({ kind, color });
const flipCard = () => makeCard({ kind: 'flip', color: null });
const wild2Card = () =>
  makeCard({ kind: 'wild2', color: null }, { kind: 'wildColor', color: null });

function setup({
  a = 'giraffe',
  b = 'camel',
  rng = seededRng(7),
  first = 'a',
} = {}) {
  const clock = { t: 1_000_000 };
  const match = new Match({
    players: [
      { id: 'a', name: 'Ada', animal: a },
      { id: 'b', name: 'Bo', animal: b },
    ],
    rng,
    now: () => clock.t,
    firstPlayerId: first,
  });
  match.startRound();
  match.startTurns();
  match.players[0].hand = [];
  match.players[1].hand = [];
  match.drawPile = [];
  match.discardPile = [num('red', 5)];
  match.side = 'light';
  match.activeColor = 'red';
  match.turnPlayerId = 'a';
  match.playedThisTurn = 0;
  match.forcedCardId = null;
  match.pendingPenalty = null;
  match.pendingPower = null;
  match.unoWindow = null;
  match.winnerId = null;
  match.phase = 'playing';
  match.currentTurnSeconds = 30;
  match.turnDeadline = clock.t + 30_000;
  return { match, clock };
}

function give(match, index, cards) {
  match.players[index].hand = cards.slice();
}

test('deck is a complete double-sided 64-card deck', () => {
  const deck = createDeck();
  assert.equal(deck.length, 64);
  const lightKinds = {};
  const darkKinds = {};
  const colorCounts = {};
  for (const card of deck) {
    lightKinds[card.light.kind] = (lightKinds[card.light.kind] || 0) + 1;
    darkKinds[card.dark.kind] = (darkKinds[card.dark.kind] || 0) + 1;
    if (card.light.color) colorCounts[card.light.color] = (colorCounts[card.light.color] || 0) + 1;
  }
  assert.equal(lightKinds.number, 40);
  assert.equal(lightKinds.draw1, 4);
  assert.equal(lightKinds.reverse, 4);
  assert.equal(lightKinds.skip, 8);
  assert.equal(lightKinds.wild, 4);
  assert.equal(lightKinds.wild2, 2);
  assert.equal(lightKinds.flip, 2);
  assert.equal(darkKinds.number, 40);
  assert.equal(darkKinds.draw5, 4);
  assert.equal(darkKinds.reverse, 4);
  assert.equal(darkKinds.skip, 4);
  assert.equal(darkKinds.skipAll, 4);
  assert.equal(darkKinds.wild, 4);
  assert.equal(darkKinds.wildColor, 2);
  assert.equal(darkKinds.flip, 2);
  assert.deepEqual(colorCounts, { red: 14, yellow: 14, green: 14, blue: 14 });
  const ids = new Set(deck.map((c) => c.id));
  assert.equal(ids.size, 64);
});

test('round setup deals six cards, leaves a number on top, starts light', () => {
  const match = new Match({
    players: [
      { id: 'a', name: 'Ada', animal: 'giraffe' },
      { id: 'b', name: 'Bo', animal: 'camel' },
    ],
    rng: seededRng(3),
    firstPlayerId: 'a',
  });
  const result = match.startRound();
  assert.equal(result.ok, true);
  assert.equal(match.phase, 'dealing');
  assert.equal(match.players[0].hand.length, 6);
  assert.equal(match.players[1].hand.length, 6);
  assert.equal(match.drawPile.length, 51);
  assert.equal(match.discardPile.length, 1);
  assert.equal(match.discardPile[0].light.kind, 'number');
  assert.equal(match.side, 'light');
  assert.equal(match.activeColor, match.discardPile[0].light.color);
  const started = match.startTurns();
  assert.equal(started.ok, true);
  assert.equal(match.phase, 'playing');
  assert.equal(match.turnPlayerId, 'a');
});

test('cards match by colour, number, symbol, and wilds', () => {
  const { match } = setup();
  const red9 = num('red', 9);
  const yellow5 = num('yellow', 5);
  const blueSkip = action('skip', 'blue');
  const wild = action('wild');
  give(match, 0, [red9, yellow5, blueSkip, wild]);
  const playable = match.legalCardIds('a');
  assert.equal(playable.length, 3);
  assert.deepEqual(new Set(playable), new Set([red9.id, yellow5.id, wild.id]));
  assert.equal(playable.includes(blueSkip.id), false);

  const { match: m2 } = setup();
  give(m2, 0, [num('yellow', 3), num('blue', 4), action('skip', 'green')]);
  assert.deepEqual(m2.legalCardIds('a'), []);
});

test('playing a card updates the pile, colour, and allows a pass', () => {
  const { match } = setup();
  const red7 = num('red', 7);
  const red9 = num('red', 9);
  give(match, 0, [red7, red9]);
  const result = match.playCard('a', red7.id);
  assert.equal(result.ok, true);
  assert.equal(match.activeColor, 'red');
  assert.equal(match.topCard().id, red7.id);
  assert.equal(match.players[0].hand.length, 1);
  assert.equal(match.canPass('a'), true);
  assert.equal(match.unoWindow.playerId, 'a');
  const passed = match.pass('a');
  assert.equal(passed.ok, true);
  assert.equal(match.turnPlayerId, 'b');
  assert.equal(match.playedThisTurn, 0);
});

test('a player can chain multiple matching cards in one turn', () => {
  const { match } = setup();
  const red7 = num('red', 7);
  const red9 = num('red', 9);
  give(match, 0, [red7, red9, num('blue', 2)]);
  assert.equal(match.playCard('a', red7.id).ok, true);
  assert.equal(match.playCard('a', red9.id).ok, true);
  assert.equal(match.players[0].hand.length, 1);
  assert.equal(match.playedThisTurn, 2);
  assert.equal(match.pass('a').ok, true);
  assert.equal(match.turnPlayerId, 'b');
});

test('reverse and skip give the player another turn after passing', () => {
  const { match } = setup();
  const skip = action('skip', 'red');
  give(match, 0, [skip, num('red', 2)]);
  assert.equal(match.playCard('a', skip.id).ok, true);
  assert.equal(match.skipNext, true);
  assert.equal(match.pass('a').ok, true);
  assert.equal(match.turnPlayerId, 'a');
  assert.equal(match.playedThisTurn, 0);
});

test('drawing an unplayable card ends the turn', () => {
  const { match } = setup();
  give(match, 0, [num('blue', 1)]);
  match.drawPile = [num('green', 7)];
  assert.equal(match.canDraw('a'), true);
  const result = match.draw('a');
  assert.equal(result.ok, true);
  assert.equal(match.players[0].hand.length, 2);
  assert.equal(match.turnPlayerId, 'b');
  assert.equal(match.forcedCardId, null);
});

test('drawing a playable card forces it to be played and ends the turn', () => {
  const { match } = setup();
  give(match, 0, [num('blue', 1)]);
  const red9 = num('red', 9);
  match.drawPile = [red9];
  assert.equal(match.draw('a').ok, true);
  assert.equal(match.forcedCardId, red9.id);
  assert.deepEqual(match.legalCardIds('a'), [red9.id]);
  assert.equal(match.canPass('a'), false);
  assert.equal(match.playCard('a', red9.id).ok, true);
  assert.equal(match.turnPlayerId, 'b');
});

test('penalty cards stack and the final target draws the total', () => {
  const { match } = setup();
  const draw1 = action('draw1', 'red');
  const draw5 = action('draw5', 'blue');
  give(match, 0, [draw1, num('red', 2)]);
  give(match, 1, [draw5, num('red', 3)]);
  match.drawPile = Array.from({ length: 8 }, (_, i) => num('green', i));
  assert.equal(match.playCard('a', draw1.id).ok, true);
  assert.equal(match.pendingPenalty.total, 1);
  assert.equal(match.pendingPenalty.responderId, 'b');
  assert.equal(match.turnPlayerId, 'b');
  assert.equal(match.respondPenalty('b', 'stack', { cardId: draw5.id }).ok, true);
  assert.equal(match.pendingPenalty.total, 6);
  assert.equal(match.pendingPenalty.responderId, 'a');
  const before = match.players[0].hand.length;
  assert.equal(match.respondPenalty('a', 'draw').ok, true);
  assert.equal(match.players[0].hand.length, before + 6);
  assert.equal(match.pendingPenalty, null);
  assert.equal(match.turnPlayerId, 'b');
});

test('UNO catch before the call draws two cards; a called WILD is safe', () => {
  const { match } = setup();
  give(match, 0, [num('red', 7), num('red', 9)]);
  match.drawPile = [num('green', 1), num('green', 2)];
  assert.equal(match.playCard('a', num('red', 9).id).ok, false); // not in hand
  const nine = match.players[0].hand.find((c) => c.light.value === 9);
  assert.equal(match.playCard('a', nine.id).ok, true);
  assert.equal(match.unoWindow.playerId, 'a');
  assert.equal(match.catchUno('b').ok, true);
  assert.equal(match.players[0].hand.length, 3);
  assert.equal(match.unoWindow, null);

  const { match: m2 } = setup();
  give(m2, 0, [num('red', 7), num('red', 9)]);
  m2.drawPile = [num('green', 1), num('green', 2)];
  const nine2 = m2.players[0].hand.find((c) => c.light.value === 9);
  assert.equal(m2.playCard('a', nine2.id).ok, true);
  assert.equal(m2.callUno('a').ok, true);
  assert.equal(m2.catchUno('b').ok, false);
  assert.equal(m2.players[0].hand.length, 1);
});

test('flip toggles the side, faces, and chosen colour', () => {
  const { match } = setup();
  const flip = flipCard();
  const paired = makeCard(
    { kind: 'draw1', color: 'red' },
    { kind: 'draw5', color: 'red' },
  );
  give(match, 0, [flip, paired]);
  assert.equal(match.playCard('a', flip.id, 'blue').ok, true);
  assert.equal(match.side, 'dark');
  assert.equal(match.activeColor, 'blue');
  assert.equal(match.topFace().kind, 'flip');
  const view = match.getView('a');
  const handFace = view.you.hand.find((c) => c.id === paired.id);
  assert.equal(handFace.face.kind, 'draw5');
  assert.equal(match.legalCardIds('a').length, 0);
});

test('giraffe eats a revealed card on use 1 and inspects on use 2', () => {
  const { match } = setup({ a: 'giraffe', b: 'camel' });
  give(match, 0, [num('red', 2), num('red', 3)]);
  const b1 = num('blue', 1);
  const b2 = num('blue', 2);
  const b3 = num('blue', 3);
  give(match, 1, [b1, b2, b3]);
  assert.equal(match.powerActions('a').giraffe, true);
  assert.equal(match.activatePower('a', 'giraffe').ok, true);
  assert.equal(match.players[0].power.charges, 1);
  assert.equal(match.pendingPower.stage, 'eat');
  const viewA = match.getView('a');
  const viewB = match.getView('b');
  assert.equal(viewA.pendingPower.cards.length, 3);
  assert.equal(viewB.pendingPower.cards, null);
  const aCardIds = match.players[0].hand.map((c) => c.id);
  assert.equal(aCardIds.some((id) => JSON.stringify(viewB).includes(id)), false);
  assert.equal(match.resolveGiraffe('a', b2.id).ok, true);
  assert.equal(match.players[1].hand.length, 2);
  assert.equal(match.removed.length, 1);
  assert.equal(match.getView('b').removed[0].value, 2);
  assert.equal(match.activatePower('a', 'giraffe').ok, true);
  assert.equal(match.pendingPower.stage, 'inspect');
  assert.equal(match.getView('a').pendingPower.cards.length, 2);
  assert.equal(match.resolveGiraffe('a').ok, true);
  assert.equal(match.players[0].power.charges, 0);
  assert.equal(match.activatePower('a', 'giraffe').ok, false);
});

test('giraffe cannot eat when the rival has only one card', () => {
  const { match } = setup({ a: 'giraffe', b: 'camel' });
  give(match, 0, [num('red', 2)]);
  give(match, 1, [num('blue', 1)]);
  assert.equal(match.powerActions('a').giraffe, false);
  assert.equal(match.activatePower('a', 'giraffe').ok, false);
});

test('snake venom disables a power or burns a charge, and quick strike shortens a turn', () => {
  const { match } = setup({ a: 'snake', b: 'raccoon' });
  give(match, 0, [num('red', 2)]);
  give(match, 1, [num('blue', 1)]);
  match.rng = () => 0;
  assert.equal(match.activatePower('a', 'venom').ok, true);
  assert.equal(match.players[1].power.disabled, true);
  assert.equal(match.players[0].power.charges, 1);

  const { match: m2 } = setup({ a: 'snake', b: 'raccoon' });
  give(m2, 0, [num('red', 2)]);
  give(m2, 1, [num('blue', 1)]);
  m2.rng = () => 1;
  assert.equal(m2.activatePower('a', 'venom').ok, true);
  assert.equal(m2.players[1].power.charges, 0);
  assert.equal(m2.getView('a').logs.some((l) => l.text.includes('burned')), true);

  const { match: m3 } = setup({ a: 'snake', b: 'camel' });
  const red = num('red', 2);
  give(m3, 0, [red, num('red', 3)]);
  give(m3, 1, [num('blue', 1)]);
  assert.equal(m3.activatePower('a', 'quick').ok, true);
  assert.equal(m3.quickStrikeFor, 'b');
  assert.equal(m3.playCard('a', red.id).ok, true);
  assert.equal(m3.pass('a').ok, true);
  assert.equal(m3.turnPlayerId, 'b');
  assert.equal(m3.currentTurnSeconds, 5);
});

test('camel absorbs a penalty and releases at least three later', () => {
  const { match } = setup({ a: 'giraffe', b: 'camel' });
  const draw1 = action('draw1', 'red');
  give(match, 0, [draw1, num('red', 2), num('red', 3)]);
  give(match, 1, [num('blue', 1), num('blue', 2)]);
  match.drawPile = Array.from({ length: 10 }, (_, i) => num('green', i));
  assert.equal(match.playCard('a', draw1.id).ok, true);
  assert.equal(match.pendingPenalty.total, 1);
  assert.equal(match.getView('b').pendingPenalty.canAbsorb, true);
  assert.equal(match.respondPenalty('b', 'absorb').ok, true);
  assert.equal(match.players[1].power.stored, 1);
  assert.equal(match.players[1].power.charges, 0);
  assert.equal(match.turnPlayerId, 'a');
  match.beginTurn('b');
  const before = match.players[0].hand.length;
  assert.equal(match.activatePower('b', 'release').ok, true);
  assert.equal(match.players[0].hand.length, before + 3);
  assert.equal(match.players[1].power.stored, 0);
  assert.equal(match.turnPlayerId, 'a');
});

test('raccoon use 1 return-both unlocks use 2, keep-both does not duplicate cards', () => {
  const { match } = setup({ a: 'raccoon', b: 'camel' });
  const own1 = num('red', 1);
  const own2 = num('red', 2);
  const own3 = num('red', 3);
  give(match, 0, [own1, own2, own3]);
  const b1 = num('blue', 1);
  const b2 = num('blue', 2);
  const b3 = num('blue', 3);
  give(match, 1, [b1, b2, b3]);
  assert.equal(match.activatePower('a', 'raccoon').ok, true);
  assert.equal(match.players[1].hand.length, 1);
  assert.equal(match.getView('a').pendingPower.stolen.length, 2);
  assert.equal(match.getView('b').pendingPower.stolen, null);
  assert.equal(match.resolveRaccoon('a', 'returnBoth').ok, true);
  assert.equal(match.players[1].hand.length, 3);
  assert.equal(match.players[0].power.use2Unlocked, true);
  assert.equal(match.players[0].power.charges, 1);
  assert.equal(match.activatePower('a', 'raccoon').ok, true);
  const stolen = match.pendingPower.stolen.map((c) => c.id);
  assert.equal(match.players[1].hand.length, 1);
  assert.equal(match.resolveRaccoon('a', 'keepBoth', { ownCardIds: [own2.id, own3.id] }).ok, true);
  assert.equal(match.players[0].hand.length, 3);
  assert.equal(match.players[1].hand.length, 3);
  const bIds = match.players[1].hand.map((c) => c.id);
  assert.equal(bIds.filter((id) => stolen.includes(id)).length, 0);
  assert.equal(new Set(bIds).size, 3);
});

test('raccoon use 2 is forfeited when the first use keeps a stolen card', () => {
  const { match } = setup({ a: 'raccoon', b: 'camel' });
  give(match, 0, [num('red', 1), num('red', 2), num('red', 3)]);
  give(match, 1, [num('blue', 1), num('blue', 2), num('blue', 3)]);
  assert.equal(match.activatePower('a', 'raccoon').ok, true);
  const stolenId = match.pendingPower.stolen[0].id;
  const ownId = match.players[0].hand[0].id;
  assert.equal(
    match.resolveRaccoon('a', 'keepOne', { returnStolenId: stolenId, ownCardIds: [ownId] }).ok,
    true,
  );
  assert.equal(match.players[0].power.use2Unlocked, false);
  assert.equal(match.players[0].power.charges, 0);
  assert.equal(match.activatePower('a', 'raccoon').ok, false);
});

test('wild draw two challenge catches an illegal wild, and fails against a clean wild', () => {
  const { match } = setup({ a: 'giraffe', b: 'camel' });
  const wild = wild2Card();
  give(match, 0, [wild, num('red', 9)]);
  give(match, 1, [num('blue', 1), num('blue', 2)]);
  match.drawPile = Array.from({ length: 8 }, (_, i) => num('green', i));
  assert.equal(match.playCard('a', wild.id, 'blue').ok, true);
  assert.equal(match.pendingPenalty.total, 2);
  assert.equal(match.getView('b').pendingPenalty.challengeAvailable, true);
  assert.equal(match.respondPenalty('b', 'challenge').ok, true);
  assert.equal(match.players[0].hand.length, 5);
  assert.equal(match.players[1].hand.length, 2);
  assert.equal(match.turnPlayerId, 'b');

  const { match: m2 } = setup({ a: 'giraffe', b: 'camel' });
  const wildClean = wild2Card();
  give(m2, 0, [wildClean, num('green', 9)]);
  give(m2, 1, [num('blue', 1), num('blue', 2)]);
  m2.drawPile = Array.from({ length: 8 }, (_, i) => num('yellow', i));
  assert.equal(m2.playCard('a', wildClean.id, 'blue').ok, true);
  assert.equal(m2.pendingPenalty.total, 2);
  assert.equal(m2.respondPenalty('b', 'challenge').ok, true);
  assert.equal(m2.players[0].hand.length, 1);
  assert.equal(m2.players[1].hand.length, 6);
  assert.equal(m2.turnPlayerId, 'a');
});

test('emptying the hand wins immediately', () => {
  const { match } = setup();
  const last = num('red', 9);
  give(match, 0, [last]);
  assert.equal(match.playCard('a', last.id).ok, true);
  assert.equal(match.phase, 'gameover');
  assert.equal(match.winnerId, 'a');
  assert.equal(match.getView('a').youWon, true);
  assert.equal(match.getView('b').youWon, false);
});

test('opponent hands are never present in a player view', () => {
  const { match } = setup();
  const a1 = num('red', 1);
  const a2 = num('red', 2);
  const b1 = num('blue', 3);
  const b2 = num('blue', 4);
  give(match, 0, [a1, a2]);
  give(match, 1, [b1, b2]);
  const view = match.getView('b');
  const json = JSON.stringify(view);
  assert.equal(json.includes(a1.id), false);
  assert.equal(json.includes(a2.id), false);
  assert.equal(json.includes(b1.id), true);
  assert.equal(view.players.find((p) => p.id === 'a').hand, undefined);
  assert.equal(view.you.hand.length, 2);
  assert.equal(view.players.find((p) => p.id === 'a').handCount, 2);
});

test('timer expiry draws and passes without hanging', () => {
  const { match, clock } = setup();
  give(match, 0, [num('blue', 1)]);
  match.drawPile = [num('green', 7)];
  clock.t += 30_001;
  const result = match.tick();
  assert.equal(result.changed, true);
  assert.equal(match.turnPlayerId, 'b');
  assert.equal(match.players[0].hand.length, 2);
});
