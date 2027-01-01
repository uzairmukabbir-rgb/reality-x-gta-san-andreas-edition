import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { createClient } from '@supabase/supabase-js';

const app = express();
app.disable('x-powered-by');
app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({ origin: process.env.ALLOWED_ORIGINS?.split(',').map(v => v.trim()).filter(Boolean) ?? false }));
app.use(express.json({ limit: '16kb' }));

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false }
}) : null;

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.ALLOWED_ORIGINS?.split(',').map(v => v.trim()).filter(Boolean) ?? false },
  maxHttpBufferSize: 16 * 1024
});

const rooms = new Map();
const socketUsers = new Map();
const MAX_PLAYERS = 6;
const ROOM_CODE = /^[A-Z0-9]{6}$/;

const health = (_req, res) => res.json({
  service: 'Reality X Game Server 2',
  status: 'online',
  authConfigured: Boolean(supabase),
  activeRooms: rooms.size,
  connectedPlayers: socketUsers.size
});
app.get('/health', health);
app.get('/healthz', health);

async function verifyToken(token) {
  if (!supabase || typeof token !== 'string' || token.length < 20) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return { id: data.user.id, email: data.user.email ?? '' };
}

function publicRoom(room) {
  return { code: room.code, players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, x: p.x, y: p.y, z: p.z })), capacity: room.capacity };
}
function leaveRoom(socket) {
  const info = socketUsers.get(socket.id);
  if (!info) return;
  const room = rooms.get(info.code);
  if (room) {
    room.players.delete(info.user.id);
    socket.to(info.code).emit('player:left', { id: info.user.id });
    if (room.players.size === 0) rooms.delete(info.code);
    else io.to(info.code).emit('room:state', publicRoom(room));
  }
  socket.leave(info.code);
  socketUsers.delete(socket.id);
}

io.use(async (socket, next) => {
  try {
    const user = await verifyToken(socket.handshake.auth?.accessToken);
    if (!user) return next(new Error('Authentication required. Please log in again.'));
    socket.user = user;
    next();
  } catch { next(new Error('Authentication could not be verified.')); }
});

io.on('connection', socket => {
  socket.on('room:create', ({ name, capacity } = {}, reply = () => {}) => {
    if (socketUsers.has(socket.id)) return reply({ ok: false, error: 'Already in a room.' });
    const playerName = String(name ?? 'Player').trim().slice(0, 24) || 'Player';
    const slots = Number(capacity);
    if (![2,3,4,5,6].includes(slots)) return reply({ ok: false, error: 'Choose a room size from 2 to 6.' });
    let code;
    do { code = Math.random().toString(36).slice(2, 8).toUpperCase(); } while (rooms.has(code));
    const room = { code, capacity: slots, players: new Map() };
    room.players.set(socket.user.id, { id: socket.user.id, name: playerName, x: 0, y: 0, z: 0 });
    rooms.set(code, room);
    socket.join(code); socketUsers.set(socket.id, { code, user: socket.user });
    reply({ ok: true, room: publicRoom(room) });
  });

  socket.on('room:join', ({ code, name } = {}, reply = () => {}) => {
    if (socketUsers.has(socket.id)) return reply({ ok: false, error: 'Already in a room.' });
    const roomCode = String(code ?? '').trim().toUpperCase();
    const room = rooms.get(roomCode);
    if (!ROOM_CODE.test(roomCode) || !room) return reply({ ok: false, error: 'Room not found.' });
    if (room.players.size >= room.capacity) return reply({ ok: false, error: 'Room is full.' });
    const playerName = String(name ?? 'Player').trim().slice(0, 24) || 'Player';
    room.players.set(socket.user.id, { id: socket.user.id, name: playerName, x: 0, y: 0, z: 0 });
    socket.join(roomCode); socketUsers.set(socket.id, { code: roomCode, user: socket.user });
    io.to(roomCode).emit('room:state', publicRoom(room));
    reply({ ok: true, room: publicRoom(room) });
  });

  socket.on('player:move', (position = {}) => {
    const info = socketUsers.get(socket.id);
    if (!info) return;
    const room = rooms.get(info.code);
    const player = room?.players.get(socket.user.id);
    if (!player) return;
    const { x, y, z } = position;
    if (![x,y,z].every(v => Number.isFinite(v) && Math.abs(v) <= 10000)) return;
    const dx=x-player.x, dy=y-player.y, dz=z-player.z;
    if (Math.hypot(dx,dy,dz) > 3) return;
    player.x=x; player.y=y; player.z=z;
    socket.to(info.code).volatile.emit('player:moved', { id: player.id, x, y, z });
  });

  socket.on('room:leave', () => leaveRoom(socket));
  socket.on('disconnect', () => leaveRoom(socket));
});

const port = Number(process.env.PORT || 10000);
httpServer.listen(port, '0.0.0.0', () => console.log(`Reality X Game Server 2 listening on ${port}`));
