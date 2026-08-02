import "dotenv/config";
import express from "express";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import { Server } from "socket.io";
import { parse as parseCookieHeader } from "cookie";
import { unsign } from "cookie-signature";
import { initDb, getRecentMessages, insertMessage } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3001;
const INVITE_CODE = process.env.INVITE_CODE;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!INVITE_CODE || !SESSION_SECRET) {
  throw new Error("INVITE_CODE and SESSION_SECRET must be set in the environment");
}

const SESSION_COOKIE = "session";
const MAX_NAME_LENGTH = 30;
const MAX_MESSAGE_LENGTH = 2000;

function readSession(signedCookies) {
  const raw = signedCookies?.[SESSION_COOKIE];
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (typeof data?.name === "string" && data.name.length > 0) return data;
  } catch {
    // ignore malformed cookie
  }
  return null;
}

const app = express();
app.use(express.json());
app.use(cookieParser(SESSION_SECRET));

app.post("/api/join", (req, res) => {
  const { code, name } = req.body ?? {};
  if (typeof code !== "string" || typeof name !== "string") {
    return res.status(400).json({ error: "Invite code and name are required." });
  }
  if (code !== INVITE_CODE) {
    return res.status(401).json({ error: "Invalid invite code." });
  }
  const trimmedName = name.trim().slice(0, MAX_NAME_LENGTH);
  if (!trimmedName) {
    return res.status(400).json({ error: "Name is required." });
  }
  res.cookie(SESSION_COOKIE, JSON.stringify({ name: trimmedName }), {
    signed: true,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 24 * 30,
  });
  res.json({ name: trimmedName });
});

app.get("/api/me", (req, res) => {
  const session = readSession(req.signedCookies);
  if (!session) return res.status(401).json({ error: "Not joined." });
  res.json({ name: session.name });
});

const clientDist = path.join(__dirname, "..", "client", "dist");
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});

const server = http.createServer(app);
const io = new Server(server);

io.use((socket, next) => {
  const cookieHeader = socket.handshake.headers.cookie;
  if (!cookieHeader) return next(new Error("unauthorized"));
  const cookies = parseCookieHeader(cookieHeader);
  const raw = cookies[SESSION_COOKIE];
  if (!raw || !raw.startsWith("s:")) return next(new Error("unauthorized"));
  const unsigned = unsign(raw.slice(2), SESSION_SECRET);
  if (unsigned === false) return next(new Error("unauthorized"));
  try {
    const data = JSON.parse(unsigned);
    if (typeof data?.name !== "string" || !data.name) throw new Error("bad session");
    socket.data.name = data.name;
    next();
  } catch {
    next(new Error("unauthorized"));
  }
});

io.on("connection", async (socket) => {
  const history = await getRecentMessages();
  socket.emit("history", history);

  socket.on("message", async (text) => {
    if (typeof text !== "string") return;
    const trimmed = text.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!trimmed) return;
    const saved = await insertMessage(socket.data.name, trimmed);
    io.emit("message", saved);
  });
});

await initDb();
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
