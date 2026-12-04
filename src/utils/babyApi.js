const axios = require("axios");

const BASE_URL_JSON =
  "https://raw.githubusercontent.com/Mostakim0978/D1PT0/refs/heads/main/baseApiUrl.json";

async function baseApi() {
  const res = await axios.get(BASE_URL_JSON, { timeout: 8000 });
  return res.data.api;
}

async function apiReply(text, uid) {
  const link = `${await baseApi()}/baby`;
  const res = await axios.get(link, {
    params: { text, senderID: uid, font: 1 },
    timeout: 10000,
  });
  return res.data.reply;
}

module.exports = { apiReply };
