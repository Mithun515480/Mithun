module.exports = {
  meta: {
    name: "ping",
    description: "বট চালু আছে কিনা চেক করে",
    aliases: ["p"],
  },
  execute: async ({ api, event }) => {
    const start = Date.now();
    api.sendMessage(`পং! 🏓 (${Date.now() - start}ms)`, event.threadID);
  },
};
