const { unban } = require("../utils/db");

module.exports = {
  meta: {
    name: "unban",
    description: "ব্যান করা ইউজারকে আনব্যান করে (রিপ্লাই করে ব্যবহার করো)",
    adminOnly: true,
  },
  execute: async ({ api, event }) => {
    const targetID = event.messageReply ? event.messageReply.senderID : null;
    if (!targetID) {
      api.sendMessage("যাকে আনব্যান করতে চাও তার মেসেজে রিপ্লাই দাও।", event.threadID);
      return;
    }
    unban(targetID);
    api.sendMessage("ইউজারকে আনব্যান করা হয়েছে।", event.threadID);
  },
};
