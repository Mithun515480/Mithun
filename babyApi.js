const axios = require("axios");

let cachedBase = null;

async function baseApiUrl() {
  if (cachedBase) return cachedBase;
  const res = await axios.get(
    "https://raw.githubusercontent.com/Mostakim0978/D1PT0/refs/heads/main/baseApiUrl.json"
  );
  cachedBase = res.data.api;
  return cachedBase;
}

async function babyLink() {
  return `${await baseApiUrl()}/baby`;
}

// ফ্রি-ফর্ম চ্যাট রিপ্লাই
async function chat(text, senderID) {
  const link = await babyLink();
  const res = await axios.get(
    `${link}?text=${encodeURIComponent(text)}&senderID=${senderID}&font=1`
  );
  return res.data.reply;
}

async function chatIntro(text, senderID) {
  const link = await babyLink();
  const res = await axios.get(
    `${link}?text=${encodeURIComponent(text)}&senderID=${senderID}&key=intro`
  );
  return res.data.reply;
}

async function teach(message, reply, senderID) {
  const link = await babyLink();
  const res = await axios.get(
    `${link}?teach=${encodeURIComponent(message)}&reply=${encodeURIComponent(reply)}&senderID=${senderID}`
  );
  return res.data;
}

async function teachIntro(message, reply, senderID) {
  const link = await babyLink();
  const res = await axios.get(
    `${link}?teach=${encodeURIComponent(message)}&senderID=${senderID}&reply=${encodeURIComponent(reply)}&key=intro`
  );
  return res.data;
}

async function teachReact(message, reactList) {
  const link = await babyLink();
  const res = await axios.get(
    `${link}?teach=${encodeURIComponent(message)}&react=${encodeURIComponent(reactList)}`
  );
  return res.data;
}

async function removeMsg(message, senderID) {
  const link = await babyLink();
  const res = await axios.get(
    `${link}?remove=${encodeURIComponent(message)}&senderID=${senderID}`
  );
  return res.data;
}

async function removeIndex(message, index) {
  const link = await babyLink();
  const res = await axios.get(
    `${link}?remove=${encodeURIComponent(message)}&index=${index}`
  );
  return res.data;
}

async function editMsg(message, newReply) {
  const link = await babyLink();
  const res = await axios.get(
    `${link}?edit=${encodeURIComponent(message)}&replace=${encodeURIComponent(newReply)}`
  );
  return res.data;
}

async function listAll() {
  const link = await babyLink();
  const res = await axios.get(`${link}?list=all`);
  return res.data;
}

async function listMsg(message) {
  const link = await babyLink();
  const res = await axios.get(`${link}?list=${encodeURIComponent(message)}`);
  return res.data;
}

module.exports = {
  baseApiUrl,
  babyLink,
  chat,
  chatIntro,
  teach,
  teachIntro,
  teachReact,
  removeMsg,
  removeIndex,
  editMsg,
  listAll,
  listMsg
};
