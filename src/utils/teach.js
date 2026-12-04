const fs = require("fs");
const path = require("path");

const TEACH_PATH = path.join(__dirname, "..", "..", "data", "teach.json");

function readTeach() {
  try {
    return JSON.parse(fs.readFileSync(TEACH_PATH, "utf8"));
  } catch (_) {
    return {};
  }
}

function writeTeach(data) {
  fs.mkdirSync(path.dirname(TEACH_PATH), { recursive: true });
  fs.writeFileSync(TEACH_PATH, JSON.stringify(data, null, 2), "utf8");
}

const norm = (s) => String(s).toLowerCase().trim();

// Add one or more replies for a trigger. Returns total reply count for that trigger.
function teach(trigger, replies) {
  const data = readTeach();
  const key = norm(trigger);
  const list = Array.isArray(replies) ? replies : [replies];
  if (!data[key]) data[key] = [];
  for (const r of list) {
    const text = String(r).trim();
    if (text && !data[key].includes(text)) data[key].push(text);
  }
  writeTeach(data);
  return data[key].length;
}

function removeTrigger(trigger) {
  const data = readTeach();
  const key = norm(trigger);
  const existed = !!data[key];
  delete data[key];
  writeTeach(data);
  return existed;
}

// Remove a single reply by 1-based index. Returns the removed text or null.
function removeAt(trigger, index) {
  const data = readTeach();
  const key = norm(trigger);
  const list = data[key];
  const i = parseInt(index, 10) - 1;
  if (!list || !(i >= 0 && i < list.length)) return null;
  const [removed] = list.splice(i, 1);
  if (list.length === 0) delete data[key];
  writeTeach(data);
  return removed;
}

function editTrigger(trigger, newReplies) {
  const data = readTeach();
  const list = (Array.isArray(newReplies) ? newReplies : [newReplies]).map((r) => String(r).trim()).filter(Boolean);
  data[norm(trigger)] = list;
  writeTeach(data);
}

function listTriggers() {
  return Object.keys(readTeach());
}

function getAll(trigger) {
  return readTeach()[norm(trigger)] || [];
}

function getReply(text) {
  const replies = getAll(text);
  if (replies.length === 0) return null;
  return replies[Math.floor(Math.random() * replies.length)];
}

module.exports = { teach, removeTrigger, removeAt, editTrigger, listTriggers, getAll, getReply, readTeach };
