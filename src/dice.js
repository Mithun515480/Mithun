const { getUser, saveUser } = require("../utils/db");

module.exports = {
  meta: {
    name: "dice",
    description: "টাকা বাজি ধরে ডাইস গেম খেলো — ব্যবহার: !dice <amount>",
    aliases: ["bet"],
  },
  execute: async ({ api, event, args }) => {
    const amount = parseInt(args[0], 10);
    const user = getUser(event.senderID);

    if (!amount || amount <= 0) {
      api.sendMessage("কত টাকা বাজি ধরবে লিখো — ব্যবহার: !dice <amount>", event.threadID);
      return;
    }
    if (amount > user.balance) {
      api.sendMessage(`তোমার এত টাকা নেই। ব্যালেন্স: ${user.balance}`, event.threadID);
      return;
    }

    const roll = Math.floor(Math.random() * 6) + 1;
    const win = roll >= 4;
    user.balance += win ? amount : -amount;
    saveUser(event.senderID, user);

    api.sendMessage(
      `🎲 ডাইসে উঠলো ${roll}। তুমি ${win ? "জিতেছো 🎉" : "হেরেছো 😢"} — নতুন ব্যালেন্স: ${user.balance}`,
      event.threadID
    );
  },
};
