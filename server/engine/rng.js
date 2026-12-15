import crypto from 'node:crypto';

/** Cryptographically fair integer in [0, max). */
export function cryptoInt(max) {
  if (!Number.isInteger(max) || max <= 0) return 0;
  return crypto.randomInt(0, max);
}

export function shuffle(array, randInt = cryptoInt) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Small deterministic RNG for tests. Not used in production.
 */
export function seededRng(seed = 123456789) {
  let state = seed >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state;
  };
  return (max) => {
    if (!max) return 0;
    return next() % max;
  };
}

export function pick(array, randInt = cryptoInt) {
  if (!array.length) return undefined;
  return array[randInt(array.length)];
}
