module.exports = {
  meta: {
    name: "nickname",
    description: "গ্রুপ নিকনেম বদলায় — ব্যবহার: !nickname নতুন নাম (রিপ্লাই দিলে সেই ইউজারের জন্য)",
    aliases: ["nick"],
  },
  execute: async ({ api, event, args }) => {
    const targetID = event.messageReply ? event.messageReply.senderID : event.senderID;
    const newNick = args.join(" ");

    if (!newNick) {
      api.sendMessage("নতুন নিকনেম লিখো — ব্যবহার: !nickname নতুন নাম", event.threadID);
      return;
    }
    try {
      await api.changeNickname(newNick, event.threadID, targetID);
      api.sendMessage("নিকনেম পরিবর্তন হয়েছে।", event.threadID);
    } catch (err) {
      api.sendMessage("নিকনেম বদলাতে ব্যর্থ।", event.threadID);
    }
  },
};
