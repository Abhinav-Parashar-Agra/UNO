import type { Animal, Color } from './types';

export const CALL_NAME = 'WILD!';
export const APP_NAME = 'WILD FLIP';

export const ANIMALS: Animal[] = ['giraffe', 'camel', 'snake', 'raccoon'];

export const ANIMAL_INFO: Record<
  Animal,
  {
    name: string;
    power: string;
    short: string;
    description: string;
    accent: string;
    soft: string;
    ink: string;
  }
> = {
  giraffe: {
    name: 'Giraffe',
    power: 'Peek & Snatch',
    short: 'See their hand. Eat a card.',
    description:
      'Use 1: privately view the rival hand, then eat one card and reveal it. Use 2: inspect the rival hand only.',
    accent: '#E9A23B',
    soft: '#FFF0C8',
    ink: '#7A4A12',
  },
  camel: {
    name: 'Camel',
    power: 'Absorb & Release',
    short: 'Swallow a penalty. Spit it back.',
    description:
      'When hit by a stacked penalty, absorb the full total and skip your turn. Later, release at least 3 cards at the rival.',
    accent: '#C98552',
    soft: '#FFE6CE',
    ink: '#6A3A1A',
  },
  snake: {
    name: 'Snake',
    power: 'Venom & Quick Strike',
    short: 'A 50/50 bite, or a 5-second turn.',
    description:
      'Venom Bite: 50/50 disable the rival power or burn one charge. Quick Strike: the rival’s next turn is only 5 seconds.',
    accent: '#2E9E79',
    soft: '#D8F5E9',
    ink: '#125441',
  },
  raccoon: {
    name: 'Raccoon',
    power: 'Pickpocket',
    short: 'Steal two. Choose what goes back.',
    description:
      'Steal 2 random cards, then return 2 cards. Return both stolen cards to unlock a second Pickpocket. Keep any and the second use is forfeited.',
    accent: '#6C7BB5',
    soft: '#E4E8FA',
    ink: '#303A67',
  },
};

export const COLOR_INFO: Record<
  Color,
  { name: string; hex: string; dark: string; soft: string; ink: string }
> = {
  red: { name: 'Red', hex: '#E94B4B', dark: '#5A1518', soft: '#FFE0DD', ink: '#7A1A1A' },
  yellow: { name: 'Yellow', hex: '#F4C542', dark: '#5A4308', soft: '#FFF2C2', ink: '#6B5000' },
  green: { name: 'Green', hex: '#45A85C', dark: '#123D22', soft: '#DDF3E2', ink: '#1E5A2E' },
  blue: { name: 'Blue', hex: '#3D8DE0', dark: '#102F55', soft: '#DCEBFC', ink: '#173E6B' },
};

export const COLOR_ORDER: Color[] = ['red', 'yellow', 'green', 'blue'];

export const KIND_LABEL: Record<string, string> = {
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

export const CALL_COPY = {
  call: `Call ${CALL_NAME}`,
  catch: 'Catch!',
  called: `${CALL_NAME} called`,
  caught: 'Caught!',
};

export const POWER_DETAILS: Record<Animal, string[]> = {
  giraffe: [
    'Use 1: view the rival hand and eat one card. The eaten card is revealed.',
    'Use 2: view the rival hand only. Order is fixed.',
    'Cannot eat if the rival has only one card.',
  ],
  camel: [
    'Absorb a stacked penalty instead of drawing; the total is stored.',
    'Absorbing immediately skips your turn.',
    'Release later to make the rival draw the stored total, minimum 3.',
    'One absorb → release cycle per match.',
  ],
  snake: [
    'Venom Bite: server rolls 50/50 — disable the rival power, or burn one of its charges.',
    'If there is no charge to burn, nothing happens and the use is consumed.',
    'Quick Strike: the rival’s next turn timer becomes 5 seconds.',
  ],
  raccoon: [
    'Steal 2 random cards and see them. Animal powers are not cards, so only normal cards are stolen.',
    'Return both stolen cards (pure peek) to unlock Pickpocket use 2.',
    'Return one stolen + one of yours, or keep both and send 2 of yours. Either forfeits use 2.',
    'Use 2 can only be unlocked by returning both on use 1.',
  ],
};
