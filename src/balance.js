const { getUser } = require("../utils/db");

module.exports = {
  meta: {
    name: "balance",
    description: "তোমার ব্যালেন্স দেখায়",
    aliases: ["bal", "money"],
  },
  execute: async ({ api, event }) => {
    const user = getUser(event.senderID);
    api.sendMessage(`💰 তোমার ব্যালেন্স: ${user.balance} টাকা`, event.threadID);
  },
};
