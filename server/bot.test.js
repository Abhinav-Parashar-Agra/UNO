import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, ANIMALS } from './engine/match.js';
import { seededRng } from './engine/rng.js';
import { botTick } from './bot.js';

function simulate(seed, animals) {
  const clock = { t: 1_000_000 };
  const match = new Match({
    players: [
      { id: 'a', name: 'Ada', animal: animals[0] },
      { id: 'b', name: 'Bo', animal: animals[1] },
    ],
    rng: seededRng(seed),
    now: () => clock.t,
    turnSeconds: 30,
  });
  match.startRound();
  match.startTurns();
  const memories = { a: {}, b: {} };
  let actions = 0;
  let timeouts = 0;

  for (let step = 0; step < 5000 && match.phase === 'playing'; step += 1) {
    let acted = false;
    for (const p of match.players) {
      const result = botTick(match, p.id, memories[p.id], clock.t);
      if (result) {
        assert.equal(result.ok, true, `bot ${p.id} action failed: ${result.error}`);
        actions += 1;
        acted = true;
        break;
      }
    }
    if (!acted) {
      clock.t += 500;
      const tick = match.tick(clock.t);
      if (tick.changed) {
        timeouts += 1;
        acted = true;
      }
    } else {
      clock.t += 700;
    }
    if (!acted) {
      clock.t += 1000;
    }
  }

  return { match, actions, timeouts, clock };
}

test('two server bots complete full matches without deadlocks', () => {
  const pairs = [
    ['giraffe', 'camel'],
    ['snake', 'raccoon'],
    ['raccoon', 'giraffe'],
    ['camel', 'snake'],
    ['giraffe', 'snake'],
    ['raccoon', 'camel'],
  ];
  for (let seed = 1; seed <= 8; seed += 1) {
    const animals = pairs[(seed - 1) % pairs.length];
    const { match, actions, timeouts } = simulate(seed, animals);
    assert.equal(
      match.phase,
      'gameover',
      `seed ${seed} (${animals.join(' vs ')}) did not finish: actions=${actions}, timeouts=${timeouts}`,
    );
    assert.ok(match.winnerId, `seed ${seed} has no winner`);
    assert.ok(actions > 5, `seed ${seed} finished suspiciously fast`);
    assert.ok(actions < 4900, `seed ${seed} used too many actions`);
  }
});

test('every animal pairing can complete a match', () => {
  for (let i = 0; i < ANIMALS.length; i += 1) {
    for (let j = i + 1; j < ANIMALS.length; j += 1) {
      const { match } = simulate(100 + i * 10 + j, [ANIMALS[i], ANIMALS[j]]);
      assert.equal(match.phase, 'gameover', `${ANIMALS[i]} vs ${ANIMALS[j]} stalled`);
    }
  }
});
