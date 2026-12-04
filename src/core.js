const path = require("path");
const loginLib = require("Mithun-fca");
const { loadCommandRegistry, loadListeners, dispatch } = require("./loader");

const LOGIN_TIMEOUT_MS = 60 * 1000;

function login(appState) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("login timeout")), LOGIN_TIMEOUT_MS);
    loginLib({ appState }, (err, api) => {
      clearTimeout(timer);
      if (err) reject(err);
      else resolve(api);
    });
  });
}

async function startKrishnaBot({ config, appStates }) {
  const commandsDir = path.join(__dirname, "commands");
  const listenersDir = path.join(__dirname, "listeners");
  const registry = loadCommandRegistry(commandsDir);
  const listeners = loadListeners(listenersDir);
  const uniqueCommands = new Set(registry.values()).size;
  console.log(`[KRISHNA] ${uniqueCommands} command(s), ${listeners.length} listener(s) loaded.`);

  // Try each cookie slot in order until one logs in.
  let api = null;
  for (const slot of appStates) {
    try {
      api = await login(slot.data);
      console.log(`[KRISHNA] Logged in using ${slot.file}`);
      break;
    } catch (err) {
      const reason = (err && (err.error || err.message)) || err;
      console.error(`[KRISHNA] ${slot.file} login failed:`, reason);
    }
  }

  if (!api) {
    console.error("[KRISHNA] সব কুকি ব্যর্থ — নতুন appstate দরকার।");
    process.exit(78);
  }

  api.setOptions({
    listenEvents: true,
    selfListen: false,
    updatePresence: true,
  });

  console.log(`[KRISHNA] ${config.botName || "Krishna Bot"} (created by ${config.creator || "Mithun"}) is online.`);
  console.log(`MODULE_COUNTS:${uniqueCommands}:${listeners.length}`);

  // The supervisor's watchdog watches for this line.
  console.log("HEARTBEAT");
  setInterval(() => console.log("HEARTBEAT"), 30 * 1000);

  api.listenMqtt((err, event) => {
    if (err) {
      console.error("[KRISHNA] Listener error:", err);
      process.exit(1); // supervisor restarts us with backoff
    }
    dispatch({ api, event, registry, listeners, config, commandsDir });
  });
}

module.exports = { startKrishnaBot };
