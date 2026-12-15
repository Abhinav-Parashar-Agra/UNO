/**
 * WILD FLIP — canonical card model.
 *
 * Every physical card is double-sided. The light face and dark face describe
 * the same physical card, exactly like a flip deck. The client only ever gets
 * the face for the side that is currently active.
 */

export const COLORS = ['red', 'yellow', 'green', 'blue'];
export const SIDES = ['light', 'dark'];

export const COLOR_LABELS = {
  red: 'Red',
  yellow: 'Yellow',
  green: 'Green',
  blue: 'Blue',
};

export const KIND_LABELS = {
  number: 'Number',
  draw1: 'Draw One',
  draw5: 'Draw Five',
  reverse: 'Reverse',
  skip: 'Skip',
  skipAll: 'Skip Everyone',
  wild: 'Wild',
  wild2: 'Wild Draw Two',
  wildColor: 'Wild Draw Colour',
  flip: 'Flip',
};

export const PENALTY_KINDS = {
  draw1: 1,
  draw5: 5,
  wild2: 2,
  wildColor: 3,
};

export const COLOR_REQUIRED_KINDS = new Set(['wild', 'wild2', 'wildColor', 'flip']);
export const PENALTY_KIND_SET = new Set(Object.keys(PENALTY_KINDS));

const number = (color, value) => ({ kind: 'number', color, value });

/**
 * Builds the 64-card double-sided deck.
 *
 * Per colour: 0-9, Draw One / Draw Five, Reverse / Reverse,
 * Skip / Skip, Skip / Skip Everyone. 14 cards x 4 colours = 56.
 * Plus 4 Wild, 2 Wild Draw Two / Wild Draw Colour, 2 Flip = 64.
 */
export function createDeck() {
  const cards = [];
  let serial = 0;
  const add = (light, dark) => {
    serial += 1;
    cards.push({ id: `c${serial}`, light, dark });
  };

  for (const color of COLORS) {
    for (let value = 0; value <= 9; value += 1) {
      add(number(color, value), number(color, value));
    }
    add({ kind: 'draw1', color }, { kind: 'draw5', color });
    add({ kind: 'reverse', color }, { kind: 'reverse', color });
    add({ kind: 'skip', color }, { kind: 'skip', color });
    add({ kind: 'skip', color }, { kind: 'skipAll', color });
  }

  for (let i = 0; i < 4; i += 1) {
    add({ kind: 'wild', color: null }, { kind: 'wild', color: null });
  }
  for (let i = 0; i < 2; i += 1) {
    add({ kind: 'wild2', color: null }, { kind: 'wildColor', color: null });
  }
  for (let i = 0; i < 2; i += 1) {
    add({ kind: 'flip', color: null }, { kind: 'flip', color: null });
  }

  return cards;
}

export function otherSide(side) {
  return side === 'light' ? 'dark' : 'light';
}

export function faceOf(card, side) {
  return card ? card[side] : null;
}

export function requiresColor(face) {
  return Boolean(face && COLOR_REQUIRED_KINDS.has(face.kind));
}

export function isPenalty(face) {
  return Boolean(face && PENALTY_KIND_SET.has(face.kind));
}

export function penaltyValue(face) {
  return face ? PENALTY_KINDS[face.kind] || 0 : 0;
}

export function isWildLike(face) {
  return Boolean(face && COLOR_REQUIRED_KINDS.has(face.kind));
}

/**
 * A card is legal when it matches the active colour, the number, or the
 * symbol. Wilds, wild draws and flips are always legal. The caller is
 * responsible for passing the correct side's face.
 */
export function isPlayable(face, topFace, activeColor) {
  if (!face) return false;
  if (isWildLike(face)) return true;
  if (face.color && face.color === activeColor) return true;
  if (!topFace) return true;
  if (face.kind === 'number' && topFace.kind === 'number' && face.value === topFace.value) {
    return true;
  }
  if (face.kind !== 'number' && face.kind === topFace.kind) return true;
  return false;
}

export function publicFace(face) {
  if (!face) return null;
  return {
    kind: face.kind,
    color: face.color || null,
    value: face.value ?? null,
    label: KIND_LABELS[face.kind] || face.kind,
  };
}

export function cardLabel(face) {
  if (!face) return 'Card';
  if (face.kind === 'number') return `${COLOR_LABELS[face.color]} ${face.value}`;
  if (face.kind === 'wild' || face.kind === 'wild2' || face.kind === 'wildColor' || face.kind === 'flip') {
    return KIND_LABELS[face.kind];
  }
  return `${COLOR_LABELS[face.color]} ${KIND_LABELS[face.kind]}`;
}
