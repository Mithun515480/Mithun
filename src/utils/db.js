const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "..", "..", "data", "db.json");

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  } catch (_) {
    return { economy: {}, banned: [] };
  }
}

function writeDB(data) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf8");
}

function getUser(uid) {
  const db = readDB();
  if (!db.economy[uid]) {
    db.economy[uid] = { balance: 0, lastDaily: 0 };
    writeDB(db);
  }
  return db.economy[uid];
}

function saveUser(uid, userData) {
  const db = readDB();
  db.economy[uid] = userData;
  writeDB(db);
}

function isBanned(uid) {
  const db = readDB();
  return (db.banned || []).includes(uid);
}

function ban(uid) {
  const db = readDB();
  db.banned = db.banned || [];
  if (!db.banned.includes(uid)) db.banned.push(uid);
  writeDB(db);
}

function unban(uid) {
  const db = readDB();
  db.banned = (db.banned || []).filter((id) => id !== uid);
  writeDB(db);
}

module.exports = { readDB, writeDB, getUser, saveUser, isBanned, ban, unban };
