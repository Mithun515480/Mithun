const { getUser, saveUser } = require("../utils/db");

const DAILY_AMOUNT = 100;
const DAY_MS = 24 * 60 * 60 * 1000;

module.exports = {
  meta: {
    name: "daily",
    description: "প্রতিদিন একবার ফ্রি টাকা নাও",
  },
  execute: async ({ api, event }) => {
    const user = getUser(event.senderID);
    const now = Date.now();

    if (now - (user.lastDaily || 0) < DAY_MS) {
      const remainingHrs = Math.ceil((DAY_MS - (now - user.lastDaily)) / (60 * 60 * 1000));
      api.sendMessage(`আজকেরটা নিয়ে ফেলেছো — আবার ${remainingHrs} ঘণ্টা পর চেষ্টা করো।`, event.threadID);
      return;
    }

    user.balance = (user.balance || 0) + DAILY_AMOUNT;
    user.lastDaily = now;
    saveUser(event.senderID, user);
    api.sendMessage(`✅ ${DAILY_AMOUNT} টাকা পেয়েছো! মোট ব্যালেন্স: ${user.balance}`, event.threadID);
  },
};
