const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  pingInterval: 25000,
  pingTimeout: 20000
});

app.get("/", (_req, res) => res.json({ name: "SurfShot Online Server", status: "online" }));
app.get("/health", (_req, res) => res.json({ ok: true }));

const rooms = new Map();
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeCode() {
  let code;
  do {
    code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
  } while (rooms.has(code));
  return code;
}
function cleanName(value) {
  return String(value || "Surfer").replace(/[<>]/g, "").trim().slice(0, 16) || "Surfer";
}
function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code || !rooms.has(code)) return;
  const room = rooms.get(code);
  room.players.delete(socket.id);
  socket.leave(code);
  socket.to(code).emit("player-left");
  if (room.players.size === 0) rooms.delete(code);
  socket.data.roomCode = null;
}
io.on("connection", socket => {
  socket.on("create-room", payload => {
    leaveRoom(socket);
    const code = makeCode();
    const player = { id: socket.id, name: cleanName(payload && payload.name), team: "blue" };
    rooms.set(code, { players: new Map([[socket.id, player]]) });
    socket.join(code);
    socket.data.roomCode = code;
    socket.emit("room-created", { code, playerId: socket.id });
  });
  socket.on("join-room", payload => {
    const code = String(payload && payload.code || "").toUpperCase();
    const room = rooms.get(code);
    if (!room) return socket.emit("room-error", { message: "Room not found. Check the code and try again." });
    if (room.players.size >= 2) return socket.emit("room-error", { message: "That room already has 2 players." });
    leaveRoom(socket);
    const player = { id: socket.id, name: cleanName(payload && payload.name), team: "red" };
    room.players.set(socket.id, player);
    socket.join(code);
    socket.data.roomCode = code;
    socket.emit("room-joined", { code, playerId: socket.id });
    const players = [...room.players.values()];
    for (const p of players) {
      io.to(p.id).emit("room-ready", {
        code, playerId: p.id, team: p.team,
        opponent: { name: players.find(other => other.id !== p.id).name }
      });
    }
  });
  socket.on("player-state", payload => {
    const code = socket.data.roomCode;
    if (!code || !payload || payload.code !== code || !rooms.has(code)) return;
    const state = payload.state || {};
    const safe = {};
    for (const key of ["x", "y", "z", "yaw", "pitch", "roll", "airSpinX", "airSpinZ", "boardTrickAngle"]) {
      const n = Number(state[key]);
      if (Number.isFinite(n)) safe[key] = Math.max(-10000, Math.min(10000, n));
    }
    safe.onWater = state.onWater !== false;
    socket.to(code).emit("player-state", { playerId: socket.id, state: safe });
  });
  socket.on("disconnect", () => leaveRoom(socket));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => console.log(`SurfShot server listening on ${PORT}`));
