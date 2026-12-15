import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { Match, ANIMALS } from './engine/match.js';
import { shuffle, cryptoInt } from './engine/rng.js';
import { botTick } from './bot.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 3001;

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOT_NAMES = ['Milo', 'Nia', 'Pip', 'Rocco', 'Ziggy', 'Cleo', 'Bramble', 'Suki'];
const ROOM_TTL = 30 * 60 * 1000;
const LOBBY_GRACE = 75 * 1000;
const DISCONNECT_FORFEIT = 45 * 1000;
const GAMEOVER_TTL = 10 * 60 * 1000;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: true, credentials: true },
  pingInterval: 20000,
  pingTimeout: 20000,
});

const rooms = new Map();

/* ------------------------------------------------------------------ */
/* Utilities                                                           */
/* ------------------------------------------------------------------ */

function makeId(prefix) {
  return `${prefix}${crypto.randomBytes(8).toString('hex')}`;
}

function makeToken() {
  return crypto.randomBytes(24).toString('hex');
}

function makeCode() {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 5; i += 1) code += CODE_ALPHABET[cryptoInt(CODE_ALPHABET.length)];
  } while (rooms.has(code));
  return code;
}

function cleanName(raw, fallback = 'Player') {
  const text = String(raw || '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, 18);
  return text || fallback;
}

function randomOtherAnimal(animal) {
  const remaining = ANIMALS.filter((a) => a !== animal);
  return remaining[cryptoInt(remaining.length)];
}

function publicRoom(room) {
  return {
    code: room.code,
    mode: room.mode,
    phase: room.phase,
    hostId: room.hostId,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      animal: p.animal,
      isBot: p.isBot,
      isHost: p.id === room.hostId,
      connected: p.connected,
    })),
    countdownEndsAt: room.countdownEndsAt,
    introEndsAt: room.introEndsAt,
    dealingEndsAt: room.dealingEndsAt,
    createdAt: room.createdAt,
    serverTime: Date.now(),
  };
}

function emitError(socket, message) {
  socket.emit('game:error', { message });
}

function broadcastRoom(room) {
  const payload = publicRoom(room);
  for (const p of room.players) {
    if (p.socketId) io.to(p.socketId).emit('room:update', payload);
  }
}

function broadcastState(room) {
  if (!room.match) return;
  for (const p of room.players) {
    if (!p.socketId) continue;
    io.to(p.socketId).emit('game:state', room.match.getView(p.id));
  }
}

function broadcastFx(room, events) {
  for (const event of events || []) {
    io.to(room.code).emit('game:fx', event);
  }
}

function syncGameOver(room) {
  if (room.match?.phase === 'gameover' && room.phase !== 'gameover') {
    room.phase = 'gameover';
    room.gameOverAt = Date.now();
    room.lastActivity = Date.now();
  }
}

function findRoomForSocket(socket) {
  const code = socket.data.roomCode;
  if (!code) return { room: null, player: null };
  const room = rooms.get(code);
  if (!room) return { room: null, player: null };
  const player = room.players.find((p) => p.id === socket.data.playerId && !p.isBot);
  return { room, player: player || null };
}

/* ------------------------------------------------------------------ */
/* Room lifecycle                                                      */
/* ------------------------------------------------------------------ */

function createRoom(mode) {
  const room = {
    code: makeCode(),
    mode,
    hostId: null,
    players: [],
    phase: 'lobby',
    createdAt: Date.now(),
    lastActivity: Date.now(),
    match: null,
    countdownEndsAt: null,
    introEndsAt: null,
    dealingEndsAt: null,
    botId: null,
    botMemory: {},
    botNextAt: 0,
    pausedAt: null,
    gameOverAt: null,
  };
  rooms.set(room.code, room);
  return room;
}

function addHuman(room, socket, name, isHost) {
  const animal = room.players.length
    ? randomOtherAnimal(room.players[0].animal)
    : ANIMALS[cryptoInt(ANIMALS.length)];
  const player = {
    id: makeId('p_'),
    name: cleanName(name),
    token: makeToken(),
    socketId: socket.id,
    animal,
    isBot: false,
    connected: true,
    disconnectedAt: null,
  };
  room.players.push(player);
  if (isHost) room.hostId = player.id;
  socket.data.roomCode = room.code;
  socket.data.playerId = player.id;
  socket.join(room.code);
  return player;
}

function addBot(room, animal) {
  const player = {
    id: makeId('bot_'),
    name: BOT_NAMES[cryptoInt(BOT_NAMES.length)],
    token: null,
    socketId: null,
    animal,
    isBot: true,
    connected: true,
    disconnectedAt: null,
  };
  room.players.push(player);
  room.botId = player.id;
  return player;
}

function sendJoined(socket, room, player) {
  socket.emit('room:joined', {
    room: publicRoom(room),
    playerId: player.id,
    token: player.token,
  });
}

function destroyRoom(room, reason) {
  if (!rooms.has(room.code)) return;
  for (const p of room.players) {
    if (p.socketId) io.to(p.socketId).emit('room:gone', { reason });
  }
  rooms.delete(room.code);
}

function removeSocketFromRoom(socket) {
  const { room, player } = findRoomForSocket(socket);
  socket.leave(socket.data.roomCode || '');
  socket.data.roomCode = null;
  socket.data.playerId = null;
  return { room, player };
}

function leaveRoom(socket, explicit = true) {
  const { room, player } = findRoomForSocket(socket);
  if (!room) {
    socket.data.roomCode = null;
    socket.data.playerId = null;
    if (explicit) socket.emit('room:left');
    return;
  }
  const code = room.code;
  socket.leave(code);
  socket.data.roomCode = null;
  socket.data.playerId = null;

  if (!player) {
    if (explicit) socket.emit('room:left');
    return;
  }

  const now = Date.now();
  room.lastActivity = now;

  if (room.mode === 'solo') {
    if (explicit) {
      destroyRoom(room, 'The solo match ended.');
      socket.emit('room:left');
    } else {
      player.connected = false;
      player.socketId = null;
      player.disconnectedAt = now;
      if (room.phase === 'playing') room.pausedAt = now;
      broadcastRoom(room);
      broadcastState(room);
    }
    return;
  }

  if (room.phase === 'playing' && room.match && room.match.phase !== 'gameover') {
    if (explicit) {
      const result = room.match.forfeit(player.id, 'left the match');
      player.connected = false;
      player.socketId = null;
      player.disconnectedAt = now;
      syncGameOver(room);
      broadcastFx(room, result.events || []);
      broadcastState(room);
      broadcastRoom(room);
      socket.emit('room:left');
      return;
    }
  }

  if (room.phase === 'lobby') {
    room.players = room.players.filter((p) => p.id !== player.id);
    if (player.id === room.hostId) {
      destroyRoom(room, 'The host left the room.');
    } else {
      broadcastRoom(room);
      broadcastState(room);
    }
    socket.emit('room:left');
    return;
  }

  if (room.phase === 'countdown' || room.phase === 'intro' || room.phase === 'dealing') {
    if (player.id === room.hostId) {
      destroyRoom(room, 'The host left the room.');
    } else {
      room.players = room.players.filter((p) => p.id !== player.id);
      room.phase = 'lobby';
      room.match = null;
      room.countdownEndsAt = null;
      room.introEndsAt = null;
      room.dealingEndsAt = null;
      broadcastRoom(room);
    }
    socket.emit('room:left');
    return;
  }

  player.connected = false;
  player.socketId = null;
  player.disconnectedAt = now;
  if (!room.players.some((p) => !p.isBot && p.connected)) {
    rooms.delete(room.code);
  } else {
    broadcastRoom(room);
    broadcastState(room);
  }
  socket.emit('room:left');
}

function startIntro(room) {
  if (!rooms.has(room.code)) return;
  if (room.players.length !== 2) {
    room.phase = 'lobby';
    room.countdownEndsAt = null;
    broadcastRoom(room);
    return;
  }
  const now = Date.now();
  try {
    room.match = new Match({
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        animal: p.animal,
      })),
      mode: room.mode,
      now: Date.now,
    });
  } catch (err) {
    console.error('Match creation failed', err);
    destroyRoom(room, 'Could not start the match.');
    return;
  }
  room.phase = 'intro';
  room.countdownEndsAt = null;
  room.introEndsAt = now + 3200;
  room.botMemory = {};
  room.botNextAt = now + 4000;
  room.lastActivity = now;
  broadcastRoom(room);
  broadcastState(room);
}

function startDealing(room) {
  if (!rooms.has(room.code) || !room.match) return;
  const now = Date.now();
  const result = room.match.startRound();
  room.phase = 'dealing';
  room.introEndsAt = null;
  room.dealingEndsAt = now + 2800;
  room.lastActivity = now;
  room.botNextAt = now + 3800;
  broadcastRoom(room);
  broadcastState(room);
  broadcastFx(room, result.events || []);
}

function startPlaying(room) {
  if (!rooms.has(room.code) || !room.match) return;
  const now = Date.now();
  const result = room.match.startTurns();
  if (!result.ok) {
    console.error('startTurns failed', result.error);
    return;
  }
  room.phase = 'playing';
  room.dealingEndsAt = null;
  room.lastActivity = now;
  room.botNextAt = now + 1200 + cryptoInt(600);
  broadcastRoom(room);
  broadcastState(room);
  broadcastFx(room, result.events || []);
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

function withPlayingRoom(socket) {
  const { room, player } = findRoomForSocket(socket);
  if (!room || !player) {
    emitError(socket, 'Room not found. Please rejoin.');
    return null;
  }
  if (room.phase !== 'playing' || !room.match) {
    emitError(socket, 'The match is not in play.');
    return null;
  }
  if (room.match.phase === 'gameover') {
    emitError(socket, 'The match is already over.');
    return null;
  }
  return { room, player };
}

function handleGameAction(socket, action) {
  const context = withPlayingRoom(socket);
  if (!context) return;
  const { room, player } = context;
  const now = Date.now();
  if (now - (socket.data.lastActionAt || 0) < 35) return;
  socket.data.lastActionAt = now;

  let result;
  try {
    result = action(room.match, player.id);
  } catch (err) {
    console.error('Action failed', err);
    emitError(socket, 'Something went wrong with that move.');
    return;
  }
  if (!result || !result.ok) {
    emitError(socket, result?.error || 'That move is not available.');
    return;
  }

  room.lastActivity = now;
  room.botNextAt = now + 800 + cryptoInt(600);
  broadcastFx(room, result.events || []);
  syncGameOver(room);
  broadcastState(room);
  broadcastRoom(room);
}

/* ------------------------------------------------------------------ */
/* Sockets                                                             */
/* ------------------------------------------------------------------ */

io.on('connection', (socket) => {
  socket.on('room:create', (payload = {}) => {
    leaveRoom(socket, false);
    const room = createRoom('multiplayer');
    const player = addHuman(room, socket, payload.name, true);
    sendJoined(socket, room, player);
    broadcastRoom(room);
  });

  socket.on('room:solo', (payload = {}) => {
    leaveRoom(socket, false);
    const room = createRoom('solo');
    const player = addHuman(room, socket, payload.name, true);
    const botAnimal = randomOtherAnimal(player.animal);
    addBot(room, botAnimal);
    sendJoined(socket, room, player);
    broadcastRoom(room);
  });

  socket.on('room:join', (payload = {}) => {
    const code = String(payload.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return emitError(socket, 'That room code does not exist.');
    if (room.mode !== 'multiplayer') return emitError(socket, 'That room is not joinable.');
    if (room.phase !== 'lobby') return emitError(socket, 'That match has already started.');
    if (room.players.length >= 2) return emitError(socket, 'That room is already full.');
    if (socket.data.roomCode === code) return;

    leaveRoom(socket, false);
    const player = addHuman(room, socket, payload.name, false);
    room.lastActivity = Date.now();
    sendJoined(socket, room, player);
    broadcastRoom(room);
    broadcastState(room);
  });

  socket.on('room:reconnect', (payload = {}) => {
    const code = String(payload.code || '').trim().toUpperCase();
    const token = String(payload.token || '');
    const room = rooms.get(code);
    if (!room) return socket.emit('room:gone', { reason: 'That room is no longer available.' });
    const player = room.players.find((p) => !p.isBot && p.token === token);
    if (!player) return socket.emit('room:gone', { reason: 'That seat is no longer available.' });

    if (player.socketId && player.socketId !== socket.id) {
      io.to(player.socketId).emit('room:gone', { reason: 'You joined from another window.' });
    }

    const now = Date.now();
    if (room.pausedAt) {
      const pausedMs = now - room.pausedAt;
      if (room.match) {
        if (room.match.turnDeadline) room.match.turnDeadline += pausedMs;
        if (room.match.unoWindow?.deadline) room.match.unoWindow.deadline += pausedMs;
        if (room.match.pendingPower?.deadline) room.match.pendingPower.deadline += pausedMs;
      }
      room.pausedAt = null;
      room.botNextAt = now + 900;
    }

    socket.data.roomCode = room.code;
    socket.data.playerId = player.id;
    player.socketId = socket.id;
    player.connected = true;
    player.disconnectedAt = null;
    socket.join(room.code);
    room.lastActivity = now;
    sendJoined(socket, room, player);
    broadcastRoom(room);
    broadcastState(room);
  });

  socket.on('room:start', () => {
    const { room, player } = findRoomForSocket(socket);
    if (!room || !player) return emitError(socket, 'Room not found.');
    if (room.hostId !== player.id) return emitError(socket, 'Only the host can start.');
    if (room.phase !== 'lobby') return emitError(socket, 'The match is already starting.');
    if (room.players.length !== 2) return emitError(socket, 'Waiting for a second player.');
    room.phase = 'countdown';
    room.countdownEndsAt = Date.now() + 3200;
    room.lastActivity = Date.now();
    broadcastRoom(room);
  });

  socket.on('room:leave', () => {
    leaveRoom(socket, true);
  });

  socket.on('game:play', (payload = {}) => {
    handleGameAction(socket, (match, playerId) =>
      match.playCard(playerId, payload.cardId, payload.color || null),
    );
  });

  socket.on('game:pass', () => {
    handleGameAction(socket, (match, playerId) => match.pass(playerId));
  });

  socket.on('game:draw', () => {
    handleGameAction(socket, (match, playerId) => match.draw(playerId));
  });

  socket.on('game:uno', () => {
    handleGameAction(socket, (match, playerId) => match.callUno(playerId));
  });

  socket.on('game:catch', () => {
    handleGameAction(socket, (match, playerId) => match.catchUno(playerId));
  });

  socket.on('game:penalty', (payload = {}) => {
    handleGameAction(socket, (match, playerId) =>
      match.respondPenalty(playerId, payload.action, {
        cardId: payload.cardId,
        color: payload.color || null,
        returnStolenId: payload.returnStolenId,
        ownCardIds: payload.ownCardIds,
      }),
    );
  });

  socket.on('power:activate', (payload = {}) => {
    handleGameAction(socket, (match, playerId) =>
      match.activatePower(playerId, payload.power, payload),
    );
  });

  socket.on('power:giraffe:resolve', (payload = {}) => {
    handleGameAction(socket, (match, playerId) =>
      match.resolveGiraffe(playerId, payload.cardId || null),
    );
  });

  socket.on('power:raccoon:resolve', (payload = {}) => {
    handleGameAction(socket, (match, playerId) =>
      match.resolveRaccoon(playerId, payload.mode, {
        returnStolenId: payload.returnStolenId,
        ownCardIds: payload.ownCardIds,
      }),
    );
  });

  socket.on('disconnect', () => {
    const { room, player } = findRoomForSocket(socket);
    if (!room || !player) return;
    if (player.socketId !== socket.id) return;
    const now = Date.now();
    player.connected = false;
    player.socketId = null;
    player.disconnectedAt = now;
    if (room.mode === 'solo' && room.phase === 'playing') {
      room.pausedAt = now;
    }
    broadcastRoom(room);
    broadcastState(room);
  });
});

/* ------------------------------------------------------------------ */
/* Tick loop                                                           */
/* ------------------------------------------------------------------ */

function maybeBot(room, now) {
  if (room.mode !== 'solo' || !room.match || room.phase !== 'playing') return;
  if (room.pausedAt) return;
  if (now < room.botNextAt) return;
  const match = room.match;
  const botId = room.botId;
  if (!botId) return;
  const involved =
    match.unoWindow ||
    match.pendingPower?.ownerId === botId ||
    match.pendingPenalty?.responderId === botId ||
    match.turnPlayerId === botId;
  if (!involved) return;

  const result = botTick(match, botId, room.botMemory, now);
  if (!result) {
    room.botNextAt = now + 300;
    return;
  }
  if (!result.ok) {
    console.error('Bot action rejected:', result.error);
    room.botNextAt = now + 1200;
    return;
  }
  room.botNextAt = now + 750 + cryptoInt(550);
  broadcastFx(room, result.events || []);
  syncGameOver(room);
  broadcastState(room);
  broadcastRoom(room);
}

function checkForfeit(room, now) {
  if (room.mode !== 'multiplayer' || room.phase !== 'playing' || !room.match) return;
  if (room.match.phase === 'gameover') return;
  for (const p of room.players) {
    if (p.isBot || p.connected || !p.disconnectedAt) continue;
    if (now - p.disconnectedAt > DISCONNECT_FORFEIT) {
      const result = room.match.forfeit(p.id, 'disconnected');
      syncGameOver(room);
      broadcastFx(room, result.events || []);
      broadcastState(room);
      broadcastRoom(room);
      return;
    }
  }
}

function cleanupRoom(room, now) {
  if (!rooms.has(room.code)) return;
  const humans = room.players.filter((p) => !p.isBot);
  const connectedHumans = humans.filter((p) => p.connected);
  const host = humans.find((p) => p.id === room.hostId);

  if (room.phase === 'lobby') {
    if (!connectedHumans.length && now - room.lastActivity > LOBBY_GRACE) {
      destroyRoom(room, 'The room timed out.');
      return;
    }
    if (host && !host.connected && host.disconnectedAt && now - host.disconnectedAt > 60000) {
      destroyRoom(room, 'The host disconnected.');
      return;
    }
  }

  if (room.phase === 'gameover') {
    const gameOverAt = room.gameOverAt || now;
    if (!connectedHumans.length && now - gameOverAt > GAMEOVER_TTL) {
      rooms.delete(room.code);
      return;
    }
  }

  if (room.mode === 'solo' && room.pausedAt && now - room.pausedAt > 5 * 60 * 1000) {
    rooms.delete(room.code);
    return;
  }

  if (now - room.lastActivity > ROOM_TTL && room.phase === 'lobby') {
    rooms.delete(room.code);
  }
}

setInterval(() => {
  const now = Date.now();
  for (const room of [...rooms.values()]) {
    if (!rooms.has(room.code)) continue;

    if (room.phase === 'countdown' && room.countdownEndsAt && now >= room.countdownEndsAt) {
      startIntro(room);
    }
    if (room.phase === 'intro' && room.introEndsAt && now >= room.introEndsAt) {
      startDealing(room);
    }
    if (room.phase === 'dealing' && room.dealingEndsAt && now >= room.dealingEndsAt) {
      startPlaying(room);
    }

    if (room.phase === 'playing' && room.match && !room.pausedAt) {
      maybeBot(room, now);
      const result = room.match.tick(now);
      if (result.changed) {
        broadcastFx(room, result.events || []);
        syncGameOver(room);
        broadcastState(room);
        broadcastRoom(room);
      }
    }

    if (room.phase === 'playing') checkForfeit(room, now);
    cleanupRoom(room, now);
  }
}, 250);

/* ------------------------------------------------------------------ */
/* Static client / health                                              */
/* ------------------------------------------------------------------ */

app.get('/api/health', (req, res) => {
  res.json({ ok: true, rooms: rooms.size, uptime: process.uptime() });
});

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { maxAge: '1h', index: false }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || !req.accepts('html')) return next();
    res.sendFile(path.join(DIST, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`WILD FLIP server listening on http://localhost:${PORT}`);
  if (!fs.existsSync(DIST)) {
    console.log('Client dev server: http://localhost:5173 (run npm run dev)');
  }
});
