module.exports = {
  meta: {
    name: "restart",
    description: "বট রিস্টার্ট করে (সুপারভাইজার অটো-রিস্টার্ট করবে)",
    adminOnly: true,
  },
  execute: async ({ api, event }) => {
    await api.sendMessage("বট রিস্টার্ট হচ্ছে...", event.threadID);
    process.exit(0);
  },
};
