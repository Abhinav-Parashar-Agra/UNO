export type Animal = 'giraffe' | 'camel' | 'snake' | 'raccoon';
export type Color = 'red' | 'yellow' | 'green' | 'blue';
export type Side = 'light' | 'dark';
export type CardKind =
  | 'number'
  | 'draw1'
  | 'draw5'
  | 'reverse'
  | 'skip'
  | 'skipAll'
  | 'wild'
  | 'wild2'
  | 'wildColor'
  | 'flip';

export type CardFace = {
  kind: CardKind;
  color: Color | null;
  value: number | null;
  label: string;
};

export type CardView = {
  id: string;
  face: CardFace;
};

export type PowerView = {
  animal: Animal;
  name: string;
  power: string;
  charges: number;
  maxCharges: number;
  disabled: boolean;
  stored: number;
  absorbed: boolean;
  venomUsed: boolean;
  quickUsed: boolean;
  uses: number;
  use2Unlocked: boolean;
  nextGiraffe: 'eat' | 'inspect' | 'none' | null;
};

export type PlayerView = {
  id: string;
  name: string;
  animal: Animal;
  handCount: number;
  connected: boolean;
  isYou: boolean;
  power: PowerView;
};

export type PowerActions = {
  giraffe: boolean;
  snakeVenom: boolean;
  snakeQuick: boolean;
  camelRelease: boolean;
  raccoon: boolean;
};

export type PendingPenalty = {
  total: number;
  chain: Array<{
    playerId: string;
    face: CardFace;
    value: number;
    color: Color | null;
  }>;
  responderId: string;
  isYourResponse: boolean;
  stackableIds: string[];
  challengeAvailable: boolean;
  challengePreviousColor: Color | null;
  canAbsorb: boolean;
  canDraw: boolean;
  deadline: number | null;
};

export type PendingPower = {
  type: 'giraffe' | 'raccoon';
  ownerId: string;
  ownerName: string;
  targetName: string;
  stage: string;
  use?: number;
  isYours: boolean;
  deadline: number;
  cards?: CardView[] | null;
  stolen?: CardView[] | null;
  options?: {
    canReturnBoth: boolean;
    canKeepOne: boolean;
    canKeepBoth: boolean;
  } | null;
};

export type UnoView = {
  playerId: string;
  playerName: string;
  isYou: boolean;
  canCall: boolean;
  canCatch: boolean;
  deadline: number;
  called: boolean;
  caught: boolean;
};

export type LogEntry = {
  id: number;
  at: number;
  text: string;
};

export type GameState = {
  mode: 'solo' | 'multiplayer';
  phase: 'intro' | 'dealing' | 'playing' | 'gameover';
  side: Side;
  activeColor: Color | null;
  topFace: CardFace | null;
  discardCount: number;
  drawCount: number;
  removed: CardFace[];
  players: PlayerView[];
  you: {
    id: string;
    name: string;
    animal: Animal;
    hand: CardView[];
    playableIds: string[];
    power: PowerView;
    powerActions: PowerActions;
    forcedCardId: string | null;
  } | null;
  turn: {
    playerId: string | null;
    isYourTurn: boolean;
    deadline: number | null;
    seconds: number;
    playedThisTurn: number;
    canPass: boolean;
    canDraw: boolean;
    quickStrike: boolean;
  };
  pendingPenalty: PendingPenalty | null;
  pendingPower: PendingPower | null;
  uno: UnoView | null;
  winnerId: string | null;
  youWon: boolean;
  logs: LogEntry[];
  serverTime: number;
  rev: number;
};

export type RoomPhase =
  | 'lobby'
  | 'countdown'
  | 'intro'
  | 'dealing'
  | 'playing'
  | 'gameover';

export type RoomPlayer = {
  id: string;
  name: string;
  animal: Animal;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
};

export type Room = {
  code: string;
  mode: 'solo' | 'multiplayer';
  phase: RoomPhase;
  hostId: string;
  players: RoomPlayer[];
  countdownEndsAt: number | null;
  introEndsAt: number | null;
  dealingEndsAt: number | null;
  createdAt: number;
  serverTime: number;
};

export type FxEvent = {
  type: string;
  [key: string]: unknown;
};

export type Toast = {
  id: number;
  kind: 'info' | 'error' | 'success' | 'uno';
  text: string;
};

export type Session = {
  code: string;
  token: string;
};

export type PendingCardChoice = {
  cardId: string;
  context: 'play' | 'stack';
};
