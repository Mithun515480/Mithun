module.exports = {
  meta: {
    name: "kick",
    description: "গ্রুপ থেকে মেম্বার রিমুভ করে — যার মেসেজে রিপ্লাই দেবে সে বের হবে",
    aliases: ["remove"],
    adminOnly: true,
  },
  execute: async ({ api, event }) => {
    const targetID = event.messageReply ? event.messageReply.senderID : null;
    if (!targetID) {
      api.sendMessage("যাকে কিক করতে চাও তার মেসেজে রিপ্লাই দিয়ে কমান্ডটা দাও।", event.threadID);
      return;
    }
    try {
      await api.removeUserFromGroup(targetID, event.threadID);
      api.sendMessage("মেম্বারকে গ্রুপ থেকে রিমুভ করা হয়েছে।", event.threadID);
    } catch (err) {
      api.sendMessage("রিমুভ করতে ব্যর্থ — বটকে গ্রুপ এডমিন করা আছে কিনা চেক করো।", event.threadID);
    }
  },
};
