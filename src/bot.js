/**
 * Child process entry — started by the supervisor (index.js).
 * Exit codes: 78 = every cookie is invalid (supervisor pauses restarts), anything else = crash (supervisor restarts).
 */
const fs = require("fs");
const path = require("path");
const { startKhishaBot } = require("./core");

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
  console.error("[KHISHA] কোনো বৈধ appstate পাওয়া যায়নি (appstate.json / appstate2.json / appstate3.json) — কুকি বসাও।");
  process.exit(78);
}

process.on("uncaughtException", (err) => {
  console.error("[KHISHA] Uncaught exception:", err);
});
process.on("unhandledRejection", (reason) => {
  console.error("[KHISHA] Unhandled rejection:", reason);
});

startKhishaBot({ config, appStates }).catch((err) => {
  console.error("[KHISHA] Fatal:", err);
  process.exit(1);
});
