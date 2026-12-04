/**
 * Krishna Bot — Supervisor
 * Runs the real bot (src/bot.js) as a child process and keeps it alive:
 *   - auto-restart with exponential backoff
 *   - freeze watchdog (no heartbeat for 10 min -> force restart)
 *   - pauses restarts when all cookies are expired (exit code 78)
 *   - web dashboard (status, live logs, start/stop/restart, cookie upload)
 *   - Telegram notifications (optional)
 *   - self-ping so Render's free tier doesn't sleep
 */
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const http = require("http");
const crypto = require("crypto");

const ROOT = __dirname;
const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config.json"), "utf8"));

const BOT_NAME = config.botName || "Krishna Bot";
const PORT = process.env.PORT || (config.dashboard && config.dashboard.port) || 3000;
const DASH_PASSWORD = process.env.DASHBOARD_PASSWORD || (config.dashboard && config.dashboard.password) || "";
const FREEZE_TIMEOUT_MS = 10 * 60 * 1000;
const STABLE_RUN_MS = 5 * 60 * 1000;
const LOG_BUFFER_SIZE = 500;
const COOKIE_FILES = { 1: "appstate.json", 2: "appstate2.json", 3: "appstate3.json" };

const state = {
  child: null,
  restarts: 0,
  lastHeartbeat: null,
  startedAt: null,
  stopped: false,
  starting: false,
  expectedExit: false,
  pausedReason: null,
  onlineSent: false,
  cmdCount: 0,
  listenerCount: 0,
  timer: null,
};

const logBuffer = [];
const sseClients = new Set();

// ───────────────────────── helpers ─────────────────────────

function pushLog(line) {
  const entry = { ts: Date.now(), line };
  logBuffer.push(entry);
  if (logBuffer.length > LOG_BUFFER_SIZE) logBuffer.shift();
  const payload = "data: " + JSON.stringify(entry) + "\n\n";
  for (const res of sseClients) {
    try { res.write(payload); } catch (_) { sseClients.delete(res); }
  }
}

function log(msg, tag = "SUPERVISOR") {
  const line = `[${tag}] ${msg}`;
  console.log(line);
  pushLog(line);
}

function isBotAlive() {
  const c = state.child;
  return !!(c && c.exitCode === null && c.signalCode === null);
}

function tgTime() {
  return new Date().toLocaleString("en-GB", { timeZone: config.timeZone || "Asia/Dhaka" });
}

async function sendTelegram(text) {
  const tg = config.telegramNotify || {};
  const token = process.env.TELEGRAM_BOT_TOKEN || tg.botToken;
  const chatId = process.env.TELEGRAM_CHAT_ID || tg.chatId;
  if (!tg.enable || !token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (_) {}
}

function killChild(signal = "SIGTERM") {
  const c = state.child;
  if (!c) return;
  try { c.kill(signal); } catch (_) {}
  if (signal === "SIGTERM") {
    setTimeout(() => { if (state.child === c && isBotAlive()) { try { c.kill("SIGKILL"); } catch (_) {} } }, 5000);
  }
}

// ───────────────────────── bot lifecycle ─────────────────────────

function trackOutput(data) {
  const str = data.toString();
  if (str.includes("HEARTBEAT")) state.lastHeartbeat = Date.now();

  const match = str.match(/MODULE_COUNTS:(\d+):(\d+)/);
  if (match) {
    state.cmdCount = parseInt(match[1], 10);
    state.listenerCount = parseInt(match[2], 10);
    if (!state.onlineSent) {
      state.onlineSent = true;
      sendTelegram(
        `🟢 <b>${BOT_NAME} — ONLINE</b>\n\n` +
        `📦 Commands: <b>${state.cmdCount}</b>\n` +
        `👂 Listeners: <b>${state.listenerCount}</b>\n` +
        `🔄 Restart count: <b>${state.restarts}</b>\n` +
        `🕐 Time: <b>${tgTime()}</b>`
      );
    }
  }
}

function startBot(reason) {
  if (state.starting || isBotAlive()) return;
  state.starting = true;
  if (reason) log(reason, "BOT");

  const delay = state.restarts === 0 ? 0 : Math.min(3000 * Math.pow(2, Math.min(state.restarts - 1, 4)), 60000);
  if (delay > 0) log(`Waiting ${delay / 1000}s before restart...`, "RESTART");

  state.timer = setTimeout(() => {
    state.timer = null;
    state.starting = false;
    if (state.stopped) return;
    spawnBot();
  }, delay);
}

function spawnBot() {
  state.lastHeartbeat = Date.now();
  state.startedAt = Date.now();
  state.onlineSent = false;
  state.pausedReason = null;
  state.expectedExit = false;

  const child = spawn(
    process.execPath,
    ["--max-old-space-size=512", path.join("src", "bot.js")],
    { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] }
  );
  state.child = child;
  let handled = false;

  child.stdout.on("data", (data) => {
    process.stdout.write(data);
    trackOutput(data);
    data.toString().split("\n").forEach((l) => { if (l.trim() && !l.includes("HEARTBEAT")) pushLog(l); });
  });
  child.stderr.on("data", (data) => {
    process.stderr.write(data);
    data.toString().split("\n").forEach((l) => { if (l.trim()) pushLog("[STDERR] " + l); });
  });

  child.on("close", (code, signal) => {
    if (handled) return;
    handled = true;
    if (state.child === child) state.child = null;
    onExit(code, signal);
  });

  child.on("error", (err) => {
    if (handled) return;
    handled = true;
    if (state.child === child) state.child = null;
    log(`Spawn error: ${err.message}`, "ERROR");
    state.restarts++;
    sendTelegram(`🔴 <b>${BOT_NAME} — SPAWN ERROR</b>\n\n⚠️ <code>${err.message}</code>\n🕐 Time: <b>${tgTime()}</b>`);
    if (!state.stopped) startBot();
  });
}

function onExit(code, signal) {
  const ranMs = Date.now() - (state.startedAt || Date.now());

  if (code === 78) {
    state.pausedReason = "cookies_expired";
    log("সব Facebook কুকি ইনভ্যালিড/এক্সপায়ার্ড। অটো-রিস্টার্ট বন্ধ। নতুন appstate দিলে (GitHub commit বা ড্যাশবোর্ড থেকে) নিজে থেকেই চালু হবে।", "COOKIE");
    sendTelegram(
      `🛑 <b>${BOT_NAME} — COOKIES EXPIRED</b>\n\n` +
      `সব কুকি ইনভ্যালিড, অটো-রিস্টার্ট পজড।\n` +
      `নতুন appstate দিলে বট নিজে চালু হবে।\n🕐 Time: <b>${tgTime()}</b>`
    );
    return;
  }

  if (state.stopped) {
    log(`Bot stopped by dashboard (code ${code})`, "BOT");
    sendTelegram(`⛔ <b>${BOT_NAME} — STOPPED</b>\n\nড্যাশবোর্ড থেকে বন্ধ করা হয়েছে\n🕐 Time: <b>${tgTime()}</b>`);
    return;
  }

  if (ranMs > STABLE_RUN_MS) state.restarts = 0;
  const crashed = code !== 0 && !state.expectedExit;
  if (crashed) {
    state.restarts++;
    sendTelegram(
      `🔴 <b>${BOT_NAME} — CRASHED</b>\n\n` +
      `💥 Exit code: <b>${code === null ? signal : code}</b>\n` +
      `🔄 Restart #<b>${state.restarts}</b>\n🕐 Time: <b>${tgTime()}</b>\n\n⏳ Auto-restarting...`
    );
  }
  startBot(`Bot exited (code ${code === null ? signal : code}) — Restart #${state.restarts}`);
}

function startWatchdog() {
  setInterval(() => {
    if (!isBotAlive() || !state.lastHeartbeat) return;
    const silent = Date.now() - state.lastHeartbeat;
    if (silent > FREEZE_TIMEOUT_MS) {
      const min = Math.floor(silent / 60000);
      log(`Bot frozen for ${min} min — force restarting...`, "WATCHDOG");
      sendTelegram(`⚠️ <b>${BOT_NAME} — FROZEN / WATCHDOG</b>\n\n🧊 No heartbeat for <b>${min} min</b>\n🕐 Time: <b>${tgTime()}</b>`);
      killChild("SIGKILL");
    }
  }, 60 * 1000);
}

function actionStart() {
  state.stopped = false;
  state.pausedReason = null;
  if (!isBotAlive()) startBot("Dashboard requested bot start");
}

function actionStop() {
  state.stopped = true;
  if (state.timer) { clearTimeout(state.timer); state.timer = null; state.starting = false; }
  killChild("SIGTERM");
}

function actionRestart() {
  state.stopped = false;
  state.pausedReason = null;
  state.restarts = 0;
  if (isBotAlive()) {
    state.expectedExit = true;
    killChild("SIGTERM"); // close handler will start it again
  } else {
    startBot("Dashboard requested bot restart");
  }
}

// ───────────────────────── web server ─────────────────────────

function sendJSON(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}

function isAuthed(req, url) {
  if (!DASH_PASSWORD) return false;
  const given = String(req.headers["x-dashboard-key"] || url.searchParams.get("key") || "");
  const a = Buffer.from(given);
  const b = Buffer.from(DASH_PASSWORD);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function authError(res) {
  if (!DASH_PASSWORD) {
    return sendJSON(res, 403, { error: "ড্যাশবোর্ড পাসওয়ার্ড সেট করা নেই — DASHBOARD_PASSWORD env বা config.json-এর dashboard.password দাও" });
  }
  return sendJSON(res, 401, { error: "ভুল পাসওয়ার্ড" });
}

function readBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(new Error("Body too large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch (_) { resolve({}); }
    });
    req.on("error", reject);
  });
}

function statusPayload() {
  const mem = process.memoryUsage();
  return {
    status: state.pausedReason ? "paused" : state.stopped ? "stopped" : isBotAlive() ? "ok" : "bot_down",
    pausedReason: state.pausedReason,
    uptime: Math.floor(process.uptime()) + "s",
    botUptime: isBotAlive() && state.startedAt ? Math.floor((Date.now() - state.startedAt) / 1000) + "s" : "—",
    restarts: state.restarts,
    lastHeartbeat: state.lastHeartbeat ? Math.floor((Date.now() - state.lastHeartbeat) / 1000) + "s ago" : "N/A",
    commands: state.cmdCount,
    listeners: state.listenerCount,
    memRss: Math.round(mem.rss / 1024 / 1024) + " MB",
    node: process.version,
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const route = url.pathname;

  try {
    if (req.method === "GET" && route === "/") {
      const html = fs.readFileSync(path.join(ROOT, "dashboard", "index.html"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(html);
    }

    // public + minimal — safe for UptimeRobot / self-ping
    if (req.method === "GET" && route === "/health") {
      return sendJSON(res, 200, { status: isBotAlive() ? "ok" : "bot_down", uptime: Math.floor(process.uptime()) + "s", restarts: state.restarts });
    }

    if (!route.startsWith("/api/")) return sendJSON(res, 404, { error: "Not found" });
    if (!isAuthed(req, url)) return authError(res);

    if (req.method === "GET" && route === "/api/status") return sendJSON(res, 200, statusPayload());
    if (req.method === "GET" && route === "/api/logs") return sendJSON(res, 200, logBuffer.slice(-200));

    if (req.method === "GET" && route === "/api/logs/stream") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });
      for (const entry of logBuffer.slice(-200)) res.write("data: " + JSON.stringify(entry) + "\n\n");
      sseClients.add(res);
      req.on("close", () => sseClients.delete(res));
      return;
    }

    if (req.method === "POST" && route.startsWith("/api/bot/")) {
      const action = route.split("/").pop();
      if (action === "restart") actionRestart();
      else if (action === "stop") actionStop();
      else if (action === "start") actionStart();
      else return sendJSON(res, 400, { error: "Unknown action" });
      log(`Dashboard action: ${action}`, "DASHBOARD");
      return sendJSON(res, 200, { ok: true, action });
    }

    if (req.method === "GET" && route === "/api/cookie/status") {
      const out = {};
      for (const [slot, file] of Object.entries(COOKIE_FILES)) {
        try {
          const arr = JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
          out[slot] = { file, valid: Array.isArray(arr) && arr.length > 0, items: Array.isArray(arr) ? arr.length : 0 };
        } catch (_) {
          out[slot] = { file, valid: false, items: 0 };
        }
      }
      return sendJSON(res, 200, out); // never returns the cookie values themselves
    }

    if (req.method === "POST" && route === "/api/cookie/save") {
      const body = await readBody(req);
      const slot = parseInt(body.slot, 10);
      if (!COOKIE_FILES[slot]) return sendJSON(res, 400, { error: "Invalid slot (1-3)" });
      let parsed;
      try { parsed = JSON.parse(body.data); } catch (_) { return sendJSON(res, 400, { error: "এটা সঠিক JSON না" }); }
      if (!Array.isArray(parsed) || parsed.length === 0) return sendJSON(res, 400, { error: "appstate একটা খালি-না-এমন JSON অ্যারে হতে হবে" });
      fs.writeFileSync(path.join(ROOT, COOKIE_FILES[slot]), JSON.stringify(parsed, null, 2), "utf8");
      log(`Cookie slot ${slot} updated via dashboard`, "COOKIE");
      return sendJSON(res, 200, { ok: true, slot, file: COOKIE_FILES[slot], items: parsed.length });
    }

    return sendJSON(res, 404, { error: "Not found" });
  } catch (err) {
    log(`Request error: ${err.message}`, "ERROR");
    if (!res.headersSent) sendJSON(res, 500, { error: "Server error" });
  }
});

server.on("error", (err) => log(`Server error: ${err.message}`, "ERROR"));
server.listen(PORT, "0.0.0.0", () => {
  log(`Dashboard running on port ${PORT}${DASH_PASSWORD ? "" : " (পাসওয়ার্ড সেট নেই — ড্যাশবোর্ড অ্যাকশন বন্ধ)"}`, "SERVER");
});

// ───────────────────────── keep-alive (Render free tier) ─────────────────────────

const SELF_URL = process.env.RENDER_EXTERNAL_URL || process.env.RAILWAY_PUBLIC_DOMAIN || process.env.APP_URL || null;
if (SELF_URL) {
  const base = SELF_URL.startsWith("http") ? SELF_URL : `https://${SELF_URL}`;
  setInterval(async () => {
    try {
      await fetch(`${base}/health`, { signal: AbortSignal.timeout(8000) });
      log(`Self-ping OK → ${base}/health`, "UPTIME");
    } catch (e) {
      log(`Self-ping failed: ${e.message}`, "UPTIME");
    }
  }, 4 * 60 * 1000);
  log(`24/7 self-ping enabled → ${base}`, "UPTIME");
} else {
  log("Self-ping বন্ধ — APP_URL env দাও (যেমন https://your-bot.onrender.com), অথবা UptimeRobot ব্যবহার করো", "UPTIME");
}

// When a cookie file changes while the bot is paused (expired cookies), start again automatically.
for (const file of Object.values(COOKIE_FILES)) {
  fs.watchFile(path.join(ROOT, file), { interval: 5000 }, (cur, prev) => {
    if (cur.mtimeMs !== prev.mtimeMs && state.pausedReason === "cookies_expired" && !state.stopped) {
      log(`${file} বদলেছে — বট আবার চালু হচ্ছে`, "COOKIE");
      state.restarts = 0;
      state.pausedReason = null;
      startBot();
    }
  });
}

// ───────────────────────── shutdown / boot ─────────────────────────

function gracefulShutdown(signal) {
  log(`Received ${signal} — shutting down...`, "SHUTDOWN");
  state.stopped = true;
  killChild("SIGTERM");
  setTimeout(() => process.exit(0), 3000);
}
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("uncaughtException", (err) => log(`Uncaught exception: ${err.stack || err.message}`, "ERROR"));
process.on("unhandledRejection", (reason) => log(`Unhandled rejection: ${reason}`, "ERROR"));

startWatchdog();
startBot("Bot is starting...");
