const express = require("express");
const { WebSocketServer, WebSocket } = require("ws");
const fetch = require("node-fetch");
const cors = require("cors");
const path = require("path");
const http = require("http");

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ─── VERİ ───
let commands = [
  { id: 1, trigger: "!discord", response: "Discord: discord.gg/sheblyss", enabled: true, uses: 0 },
  { id: 2, trigger: "!instagram", response: "Instagram: @sheblyss — takip et!", enabled: true, uses: 0 },
  { id: 3, trigger: "!schedule", response: "Her gün 20:00-24:00 yayındayım!", enabled: true, uses: 0 },
];

let channelName = process.env.KICK_CHANNEL || "sheblyss";
let botActive = true;
let stats = { current: 0, peak: 0, messages: 0, commandsUsed: 0 };
let kickWs = null;

// ─── KİCK API ───
async function getChannelInfo(channel) {
  try {
    const res = await fetch(`https://kick.com/api/v2/channels/${channel}`);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      viewers: data?.livestream?.viewer_count || 0,
      isLive: data?.livestream?.is_live || false,
      title: data?.livestream?.session_title || "",
    };
  } catch { return null; }
}

// ─── KİCK CHAT WEBSOCKET ───
async function connectKick(channel) {
  try {
    const res = await fetch(`https://kick.com/api/v2/channels/${channel}`);
    if (!res.ok) return;
    const data = await res.json();
    const chatroomId = data?.chatroom?.id;
    if (!chatroomId) { console.log("[BOT] Chatroom ID bulunamadı"); return; }

    console.log(`[BOT] Bağlanılıyor → ${channel} (chatroom: ${chatroomId})`);

    kickWs = new WebSocket(
      "wss://ws-us2.pusher.com/app/32cbd69e4b950bf97679?protocol=7&client=js&version=8.4.0&flash=false"
    );

    kickWs.on("open", () => {
      kickWs.send(JSON.stringify({
        event: "pusher:subscribe",
        data: { auth: "", channel: `chatrooms.${chatroomId}.v2` }
      }));
      broadcast({ type: "bot_connected", channel });
      console.log(`[BOT] Bağlandı ✓`);
    });

    kickWs.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.event === "pusher:ping") {
          kickWs.send(JSON.stringify({ event: "pusher:pong", data: {} }));
          return;
        }
        if (msg.event === "App\\Events\\ChatMessageEvent") {
          const p = JSON.parse(msg.data);
          const username = p?.sender?.username || "?";
          const content = p?.content || "";
          stats.messages++;
          broadcast({ type: "chat_message", username, content });
          // Komut kontrolü
          if (botActive && content.startsWith("!")) {
            const cmd = commands.find(c => c.enabled && c.trigger === content.trim().toLowerCase());
            if (cmd) {
              cmd.uses++;
              stats.commandsUsed++;
              broadcast({ type: "command_triggered", trigger: cmd.trigger, response: cmd.response, username });
              console.log(`[BOT] ${username} → ${cmd.trigger}`);
              // Gerçek chat'e yazmak için Kick OAuth token gerekir (ileride eklenecek)
            }
          }
        }
      } catch {}
    });

    kickWs.on("close", () => {
      console.log("[BOT] Bağlantı koptu, 5sn sonra tekrar...");
      broadcast({ type: "bot_disconnected" });
      setTimeout(() => connectKick(channel), 5000);
    });

    kickWs.on("error", (e) => console.error("[BOT] Hata:", e.message));

  } catch (e) { console.error("[BOT] Connect hatası:", e.message); }
}

// ─── DASHBOARD WS ───
const wss = new WebSocketServer({ server });
const clients = new Set();

wss.on("connection", (ws) => {
  clients.add(ws);
  ws.send(JSON.stringify({ type: "init", commands, stats, botActive, channel: channelName }));
  ws.on("close", () => clients.delete(ws));
});

function broadcast(data) {
  const msg = JSON.stringify(data);
  clients.forEach(c => { if (c.readyState === WebSocket.OPEN) c.send(msg); });
}

// Viewer sayısını her 15sn güncelle
setInterval(async () => {
  const info = await getChannelInfo(channelName);
  if (info) {
    stats.current = info.viewers;
    if (info.viewers > stats.peak) stats.peak = info.viewers;
    broadcast({ type: "stats_update", stats, isLive: info.isLive });
  }
}, 15000);

// ─── API ───
app.get("/api/commands", (_, res) => res.json(commands));

app.post("/api/commands", (req, res) => {
  const { trigger, response } = req.body;
  if (!trigger || !response) return res.status(400).json({ error: "Trigger ve response zorunlu" });
  const t = (trigger.startsWith("!") ? trigger : "!" + trigger).toLowerCase();
  if (commands.find(c => c.trigger === t)) return res.status(400).json({ error: "Bu komut zaten var" });
  const cmd = { id: Date.now(), trigger: t, response, enabled: true, uses: 0 };
  commands.push(cmd);
  broadcast({ type: "commands_updated", commands });
  res.json(cmd);
});

app.put("/api/commands/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const i = commands.findIndex(c => c.id === id);
  if (i === -1) return res.status(404).json({ error: "Bulunamadı" });
  commands[i] = { ...commands[i], ...req.body };
  broadcast({ type: "commands_updated", commands });
  res.json(commands[i]);
});

app.delete("/api/commands/:id", (req, res) => {
  const id = parseInt(req.params.id);
  commands = commands.filter(c => c.id !== id);
  broadcast({ type: "commands_updated", commands });
  res.json({ ok: true });
});

app.post("/api/bot/toggle", (_, res) => {
  botActive = !botActive;
  broadcast({ type: "bot_toggled", botActive });
  res.json({ botActive });
});

app.get("/api/stats", (_, res) => res.json({ stats, botActive, channel: channelName }));

// ─── BAŞLAT ───
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n⚡ KickBot çalışıyor → http://localhost:${PORT}`);
  connectKick(channelName);
});
