function fmt(sec) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return `${d} দিন ${h} ঘণ্টা ${m} মিনিট ${s} সেকেন্ড`;
}

module.exports = {
  meta: {
    name: "uptime",
    description: "বট কতক্ষণ ধরে চালু আছে দেখায়",
    aliases: ["up", "runtime"],
  },
  execute: async ({ api, event, config }) => {
    const mem = Math.round(process.memoryUsage().rss / 1024 / 1024);
    const msg =
      `🤖 ${config.botName || "Krishna Bot"}\n` +
      `⏱ আপটাইম: ${fmt(process.uptime())}\n` +
      `💾 মেমরি: ${mem} MB\n` +
      `🟢 Node: ${process.version}\n` +
      `👑 Created by ${config.creator || "Mithun"}`;
    api.sendMessage(msg, event.threadID, undefined, event.messageID);
  },
};
