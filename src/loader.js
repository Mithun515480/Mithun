const fs = require("fs");
const path = require("path");
const { isBanned } = require("./utils/db");

/**
 * Loads every .js file in a folder as a Krishna command module.
 * Expected shape: module.exports = { meta: { name, description, aliases, adminOnly }, execute: async (ctx) => {} }
 */
function loadCommandRegistry(dir) {
  const registry = new Map();
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".js"));

  for (const file of files) {
    const fullPath = path.join(dir, file);
    let mod;
    try {
      delete require.cache[require.resolve(fullPath)];
      mod = require(fullPath);
    } catch (err) {
      console.error(`[KRISHNA] ${file} লোড হয়নি (সিনট্যাক্স/ইমপোর্ট এরর):`, err.message);
      continue;
    }

    if (!mod.meta || !mod.meta.name || typeof mod.execute !== "function") {
      console.warn(`[KRISHNA] Skipped ${file} — needs "meta.name" and "execute".`);
      continue;
    }

    const key = mod.meta.name.toLowerCase();
    registry.set(key, mod);

    for (const alias of mod.meta.aliases || []) {
      registry.set(alias.toLowerCase(), mod);
    }
  }
  return registry;
}

/**
 * Loads passive listeners (run on every message, no prefix needed).
 * Expected shape: module.exports = { onMessage: async ({ api, event, config }) => boolean }
 */
function loadListeners(dir) {
  const listeners = [];
  if (!fs.existsSync(dir)) return listeners;

  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".js"));
  for (const file of files) {
    const fullPath = path.join(dir, file);
    let mod;
    try {
      delete require.cache[require.resolve(fullPath)];
      mod = require(fullPath);
    } catch (err) {
      console.error(`[KRISHNA] listener ${file} লোড হয়নি (সিনট্যাক্স/ইমপোর্ট এরর):`, err.message);
      continue;
    }

    if (typeof mod.onMessage !== "function") {
      console.warn(`[KRISHNA] Skipped listener ${file} — needs "onMessage".`);
      continue;
    }
    listeners.push(mod);
  }
  return listeners;
}

async function dispatch({ api, event, registry, listeners, config, commandsDir }) {
  if (event.type !== "message" && event.type !== "message_reply") return;
  if (!event.body) return;
  if (isBanned(event.senderID)) return;

  // Passive listeners run on every message, regardless of prefix — e.g. wake-word chat.
  for (const listener of listeners || []) {
    try {
      const handled = await listener.onMessage({ api, event, config });
      if (handled) return;
    } catch (err) {
      console.error("[KRISHNA] Listener error:", err);
    }
  }

  const prefix = config.prefix || "!";
  if (!event.body.startsWith(prefix)) return;

  const args = event.body.slice(prefix.length).trim().split(/\s+/);
  const name = args.shift().toLowerCase();
  if (!name) return;

  const command = registry.get(name);
  if (!command) return;

  if (command.meta.adminOnly && !(config.adminIDs || []).includes(event.senderID)) {
    api.sendMessage("এই কমান্ডটা শুধু অ্যাডমিনদের জন্য।", event.threadID);
    return;
  }

  try {
    await command.execute({ api, event, args, config, registry, commandsDir });
  } catch (err) {
    console.error(`[KRISHNA] Command "${name}" failed:`, err);
    api.sendMessage("এই কমান্ড চালাতে গিয়ে একটা এরর হয়েছে।", event.threadID);
  }
}

module.exports = { loadCommandRegistry, loadListeners, dispatch };
