const axios = require("axios");

module.exports = {
  meta: {
    name: "pp",
    description: "প্রোফাইল পিকচার দেখায় — ব্যবহার: !pp [@mention | রিপ্লাই | uid]",
    aliases: ["pfp"],
  },
  execute: async ({ api, event, args }) => {
    let targetID;

    if (event.mentions && Object.keys(event.mentions).length > 0) {
      targetID = Object.keys(event.mentions)[0];
    } else if (event.messageReply) {
      targetID = event.messageReply.senderID;
    } else if (args[0] && !isNaN(args[0])) {
      targetID = args[0];
    } else {
      targetID = event.senderID;
    }

    try {
      const url = `https://graph.facebook.com/${targetID}/picture?width=720&height=720&access_token=6628568379|c1e620fa708a1d5696fb991c1bde5662`;
      const res = await axios.get(url, { responseType: "stream" });

      api.sendMessage(
        { body: `📷 প্রোফাইল পিকচার\n👤 UID: ${targetID}`, attachment: res.data },
        event.threadID,
        undefined,
        event.messageID
      );
    } catch (err) {
      console.error("[KRISHNA] pp command error:", err.message);
      api.sendMessage("❌ প্রোফাইল পিকচার আনতে ব্যর্থ হয়েছি।", event.threadID, undefined, event.messageID);
    }
  },
};
