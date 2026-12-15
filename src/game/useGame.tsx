import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { socket } from './socket';
import { faceName } from './display';
import type {
  CardFace,
  FxEvent,
  GameState,
  Room,
  Session,
  Toast,
} from './types';

const SESSION_KEY = 'wildflip.session';
const NAME_KEY = 'wildflip.name';

type MenuView = 'main' | 'multi';

type GameApi = {
  connected: boolean;
  rejoining: boolean;
  room: Room | null;
  game: GameState | null;
  playerId: string | null;
  name: string;
  setName: (name: string) => void;
  menuView: MenuView;
  setMenuView: (view: MenuView) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  notify: (kind: Toast['kind'], text: string) => void;
  fxQueue: FxEvent[];
  dismissFx: () => void;
  createRoom: () => void;
  joinRoom: (code: string) => void;
  startSolo: () => void;
  startMatch: () => void;
  leaveRoom: () => void;
  playCard: (cardId: string, color?: string | null) => void;
  pass: () => void;
  draw: () => void;
  callUno: () => void;
  catchUno: () => void;
  respondPenalty: (
    action: 'draw' | 'stack' | 'absorb' | 'challenge',
    payload?: { cardId?: string; color?: string | null },
  ) => void;
  activatePower: (power: string) => void;
  resolveGiraffe: (cardId?: string | null) => void;
  resolveRaccoon: (
    mode: 'returnBoth' | 'keepOne' | 'keepBoth',
    payload?: { returnStolenId?: string; ownCardIds?: string[] },
  ) => void;
};

const GameContext = createContext<GameApi | null>(null);

function readSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (parsed?.code && parsed?.token) return parsed;
  } catch {
    /* ignore */
  }
  return null;
}

function writeSession(session: Session | null) {
  try {
    if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

function readName(): string {
  try {
    return localStorage.getItem(NAME_KEY) || '';
  } catch {
    return '';
  }
}

function playerName(game: GameState | null, id?: string | null): string {
  if (!game || !id) return 'Rival';
  const p = game.players.find((x) => x.id === id);
  if (!p) return 'Rival';
  return p.isYou ? 'You' : p.name;
}

function eventFace(event: FxEvent): CardFace | null {
  return (event.face as CardFace | undefined) || null;
}

function toastForEvent(event: FxEvent, game: GameState | null): Omit<Toast, 'id'> | null {
  const type = event.type;
  const who = playerName(game, event.playerId as string | undefined);
  switch (type) {
    case 'card:play': {
      const face = eventFace(event);
      return { kind: 'info', text: `${who} played ${faceName(face)}.` };
    }
    case 'flip':
      return { kind: 'info', text: `The table flips to the ${String(event.side)} side.` };
    case 'penalty:start':
      return {
        kind: 'error',
        text: `${who} played ${faceName(eventFace(event))} — +${String(event.total)} incoming!`,
      };
    case 'penalty:stack':
      return { kind: 'error', text: `Stacked! Incoming is now +${String(event.total)}.` };
    case 'penalty:resolve':
      return {
        kind: 'info',
        text: `${playerName(game, event.playerId as string)} drew ${String(event.drawn ?? event.total)} penalty cards.`,
      };
    case 'draw':
      return {
        kind: 'info',
        text: `${playerName(game, event.playerId as string)} drew ${String(event.count)} card${Number(event.count) === 1 ? '' : 's'}.`,
      };
    case 'draw:playable':
      return { kind: 'info', text: 'The drawn card is playable — play it now.' };
    case 'uno:window':
      return {
        kind: 'uno',
        text: `${playerName(game, event.playerId as string)} is down to one card!`,
      };
    case 'uno:call':
      return { kind: 'uno', text: `${playerName(game, event.playerId as string)} called WILD!` };
    case 'uno:catch':
      return {
        kind: 'uno',
        text: `${playerName(game, event.catcherId as string)} caught ${playerName(game, event.playerId as string)}! +2 cards.`,
      };
    case 'uno:expire':
      return null;
    case 'power:giraffe':
      return {
        kind: 'info',
        text:
          event.stage === 'eat'
            ? 'The giraffe stretches over the table…'
            : 'The giraffe leans in for a peek…',
      };
    case 'power:giraffe:eat':
      return {
        kind: 'success',
        text: `The giraffe ate ${faceName(eventFace(event))} and revealed it.`,
      };
    case 'power:giraffe:inspect':
      return { kind: 'info', text: 'The giraffe inspected the rival hand.' };
    case 'power:snake:venom':
      return {
        kind: event.outcome === 'disable' ? 'error' : 'info',
        text:
          event.outcome === 'disable'
            ? 'Venom Bite disabled the rival animal power!'
            : event.burned
              ? 'Venom Bite burned one rival power charge!'
              : 'Venom Bite found nothing to burn.',
      };
    case 'power:snake:quick':
      return { kind: 'error', text: 'Quick Strike! The rival’s next turn is 5 seconds.' };
    case 'power:camel:absorb':
      return { kind: 'info', text: `The camel absorbed +${String(event.total)}.` };
    case 'power:camel:release':
      return {
        kind: 'success',
        text: `The camel released ${String(event.amount)} cards at the rival!`,
      };
    case 'power:raccoon':
      return { kind: 'info', text: 'The raccoon pickpocketed two cards…' };
    case 'power:raccoon:resolve':
      return {
        kind: 'info',
        text:
          event.mode === 'returnBoth'
            ? 'Raccoon returned both stolen cards.'
            : 'Raccoon kept a stolen card.',
      };
    case 'challenge':
      return {
        kind: event.success ? 'success' : 'error',
        text: event.success
          ? 'Challenge successful! The Wild Draw Two player drew 4.'
          : 'Challenge failed — the challenger draws the stack plus 2.',
      };
    case 'win':
      return {
        kind: 'success',
        text: `${playerName(game, event.winnerId as string)} wins the match!`,
      };
    case 'turn:change':
    case 'turn:pass':
      return null;
    default:
      return null;
  }
}

const MAJOR_FX = new Set([
  'flip',
  'challenge',
  'power:giraffe',
  'power:giraffe:eat',
  'power:giraffe:inspect',
  'power:snake:venom',
  'power:snake:quick',
  'power:camel:absorb',
  'power:camel:release',
  'power:raccoon',
  'power:raccoon:resolve',
  'uno:call',
  'uno:catch',
  'win',
]);

let toastSeq = 0;

export function GameProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(socket.connected);
  const [rejoining, setRejoining] = useState(() => Boolean(readSession()));
  const [room, setRoom] = useState<Room | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [name, setNameState] = useState(readName);
  const [menuView, setMenuView] = useState<MenuView>('main');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [fxQueue, setFxQueue] = useState<FxEvent[]>([]);
  const gameRef = useRef<GameState | null>(null);
  const sessionRef = useRef<Session | null>(readSession());
  const rejoinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = ++toastSeq;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4600);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (kind: Toast['kind'], text: string) => {
      addToast({ kind, text });
    },
    [addToast],
  );

  const dismissFx = useCallback(() => {
    setFxQueue((prev) => prev.slice(1));
  }, []);

  const clearSession = useCallback(() => {
    sessionRef.current = null;
    writeSession(null);
    setRoom(null);
    setGame(null);
    setPlayerId(null);
    setRejoining(false);
  }, []);

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      const session = sessionRef.current;
      if (session) {
        setRejoining(true);
        socket.emit('room:reconnect', { code: session.code, token: session.token });
        if (rejoinTimerRef.current) window.clearTimeout(rejoinTimerRef.current);
        rejoinTimerRef.current = window.setTimeout(() => setRejoining(false), 5000);
      } else {
        setRejoining(false);
      }
    };
    const onDisconnect = () => setConnected(false);
    const onConnectError = () => setConnected(false);
    const onJoined = (payload: {
      room: Room;
      playerId: string;
      token: string;
    }) => {
      sessionRef.current = { code: payload.room.code, token: payload.token };
      writeSession(sessionRef.current);
      setRoom(payload.room);
      setPlayerId(payload.playerId);
      setRejoining(false);
      if (rejoinTimerRef.current) {
        window.clearTimeout(rejoinTimerRef.current);
        rejoinTimerRef.current = null;
      }
    };
    const onRoomUpdate = (next: Room) => {
      setRoom(next);
      if (next.phase === 'lobby') setGame(null);
    };
    const onState = (next: GameState) => {
      setGame(next);
      gameRef.current = next;
    };
    const onFx = (event: FxEvent) => {
      const toast = toastForEvent(event, gameRef.current);
      if (toast) addToast(toast);
      if (MAJOR_FX.has(event.type)) {
        setFxQueue((prev) => [...prev.slice(-6), event]);
      }
    };
    const onError = (payload: { message?: string }) => {
      addToast({ kind: 'error', text: payload.message || 'Something went wrong.' });
    };
    const onRoomGone = (payload: { reason?: string }) => {
      clearSession();
      setMenuView('main');
      addToast({
        kind: 'info',
        text: payload.reason || 'That table is no longer available.',
      });
    };
    const onLeft = () => {
      clearSession();
      setMenuView('main');
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('room:joined', onJoined);
    socket.on('room:update', onRoomUpdate);
    socket.on('game:state', onState);
    socket.on('game:fx', onFx);
    socket.on('game:error', onError);
    socket.on('room:gone', onRoomGone);
    socket.on('room:left', onLeft);

    if (!socket.connected) socket.connect();
    else onConnect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('room:joined', onJoined);
      socket.off('room:update', onRoomUpdate);
      socket.off('game:state', onState);
      socket.off('game:fx', onFx);
      socket.off('game:error', onError);
      socket.off('room:gone', onRoomGone);
      socket.off('room:left', onLeft);
      if (rejoinTimerRef.current) window.clearTimeout(rejoinTimerRef.current);
    };
  }, [addToast, clearSession]);

  const setName = useCallback((next: string) => {
    const value = next.slice(0, 18);
    setNameState(value);
    try {
      localStorage.setItem(NAME_KEY, value);
    } catch {
      /* ignore */
    }
  }, []);

  const safeName = name.trim() || 'Player';

  const createRoom = useCallback(() => {
    socket.emit('room:create', { name: safeName });
  }, [safeName]);

  const joinRoom = useCallback(
    (code: string) => {
      socket.emit('room:join', { code: code.trim().toUpperCase(), name: safeName });
    },
    [safeName],
  );

  const startSolo = useCallback(() => {
    socket.emit('room:solo', { name: safeName });
  }, [safeName]);

  const startMatch = useCallback(() => {
    socket.emit('room:start');
  }, []);

  const leaveRoom = useCallback(() => {
    socket.emit('room:leave');
    clearSession();
    setMenuView('main');
  }, [clearSession]);

  const playCard = useCallback((cardId: string, color?: string | null) => {
    socket.emit('game:play', { cardId, color: color || null });
  }, []);

  const pass = useCallback(() => socket.emit('game:pass'), []);
  const draw = useCallback(() => socket.emit('game:draw'), []);
  const callUno = useCallback(() => socket.emit('game:uno'), []);
  const catchUno = useCallback(() => socket.emit('game:catch'), []);

  const respondPenalty = useCallback(
    (
      action: 'draw' | 'stack' | 'absorb' | 'challenge',
      payload?: { cardId?: string; color?: string | null },
    ) => {
      socket.emit('game:penalty', {
        action,
        cardId: payload?.cardId,
        color: payload?.color || null,
      });
    },
    [],
  );

  const activatePower = useCallback((power: string) => {
    socket.emit('power:activate', { power });
  }, []);

  const resolveGiraffe = useCallback((cardId?: string | null) => {
    socket.emit('power:giraffe:resolve', { cardId: cardId || null });
  }, []);

  const resolveRaccoon = useCallback(
    (
      mode: 'returnBoth' | 'keepOne' | 'keepBoth',
      payload?: { returnStolenId?: string; ownCardIds?: string[] },
    ) => {
      socket.emit('power:raccoon:resolve', {
        mode,
        returnStolenId: payload?.returnStolenId,
        ownCardIds: payload?.ownCardIds,
      });
    },
    [],
  );

  const value = useMemo<GameApi>(
    () => ({
      connected,
      rejoining,
      room,
      game,
      playerId,
      name,
      setName,
      menuView,
      setMenuView,
      toasts,
      dismissToast,
      notify,
      fxQueue,
      dismissFx,
      createRoom,
      joinRoom,
      startSolo,
      startMatch,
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
    }),
    [
      connected,
      rejoining,
      room,
      game,
      playerId,
      name,
      setName,
      menuView,
      toasts,
      dismissToast,
      notify,
      fxQueue,
      dismissFx,
      createRoom,
      joinRoom,
      startSolo,
      startMatch,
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
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameApi {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
