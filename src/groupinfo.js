module.exports = {
  meta: {
    name: "groupinfo",
    description: "এই গ্রুপের তথ্য দেখায়",
    aliases: ["gcinfo"],
  },
  execute: async ({ api, event }) => {
    try {
      const info = await api.getThreadInfo(event.threadID);
      const msg =
        `📌 গ্রুপ নাম: ${info.threadName || "নেই"}\n` +
        `👥 মেম্বার সংখ্যা: ${(info.participantIDs || []).length}\n` +
        `🆔 থ্রেড আইডি: ${event.threadID}\n` +
        `👑 অ্যাডমিন সংখ্যা: ${(info.adminIDs || []).length}`;
      api.sendMessage(msg, event.threadID);
    } catch (err) {
      api.sendMessage("গ্রুপের তথ্য আনতে ব্যর্থ।", event.threadID);
    }
  },
};
