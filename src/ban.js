const { ban } = require("../utils/db");

module.exports = {
  meta: {
    name: "ban",
    description: "কোনো ইউজারকে বট ব্যবহার থেকে ব্যান করে (রিপ্লাই করে ব্যবহার করো)",
    adminOnly: true,
  },
  execute: async ({ api, event }) => {
    const targetID = event.messageReply ? event.messageReply.senderID : null;
    if (!targetID) {
      api.sendMessage("যাকে ব্যান করতে চাও তার মেসেজে রিপ্লাই দাও।", event.threadID);
      return;
    }
    ban(targetID);
    api.sendMessage("ইউজারকে বট থেকে ব্যান করা হয়েছে।", event.threadID);
  },
};
