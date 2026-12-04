/**
 * Child process entry — started by the supervisor (index.js).
 * Exit codes: 78 = every cookie is invalid (supervisor pauses restarts), anything else = crash (supervisor restarts).
 */
const fs = require("fs");
const path = require("path");

// Rebrand log text printed by the login library itself (strings hardcoded inside the npm package).
// Case-sensitive on purpose, so module names like 'sagor-fca' in real error messages stay readable.
function rebrand(chunk) {
  if (typeof chunk !== "string") chunk = Buffer.isBuffer(chunk) ? chunk.toString("utf8") : String(chunk);
  return chunk
    .replace(/Powered by (MITHUN|mithun)/g, "Powered by Mithun")
    .replace(/(MITHUN|mithun)[ -]FCA/g, "Mithun FCA")
    .replace(/MITHUN|mithun/g, "Mithun");
}
for (const stream of [process.stdout, process.stderr]) {
  const original = stream.write.bind(stream);
  stream.write = (chunk, encoding, cb) => original(rebrand(chunk), encoding, cb);
}

const { startKrishnaBot } = require("./core");

const ROOT = path.join(__dirname, "..");
const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config.json"), "utf8"));

const COOKIE_FILES = ["appstate.json", "appstate2.json", "appstate3.json"];

const appStates = [];
for (const file of COOKIE_FILES) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
    if (Array.isArray(data) && data.length > 0) appStates.push({ file, data });
  } catch (_) {
    // slot missing or unreadable — skip it
  }
}

if (appStates.length === 0) {
  console.error("[KRISHNA] কোনো বৈধ appstate পাওয়া যায়নি (appstate.json / appstate2.json / appstate3.json) — কুকি বসাও।");
  process.exit(78);
}

process.on("uncaughtException", (err) => {
  console.error("[KRISHNA] Uncaught exception:", err);
});
process.on("unhandledRejection", (reason) => {
  console.error("[KRISHNA] Unhandled rejection:", reason);
});

startKrishnaBot({ config, appStates }).catch((err) => {
  console.error("[KRISHNA] Fatal:", err);
  process.exit(1);
});
