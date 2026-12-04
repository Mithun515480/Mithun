const axios = require("axios");

module.exports = {
  meta: {
    name: "tiktok",
    description: "টিকটক ভিডিও ওয়াটারমার্ক ছাড়া ডাউনলোড করে পাঠায় — ব্যবহার: !tiktok <link>",
    aliases: ["tt"],
  },
  execute: async ({ api, event, args }) => {
    const url = args[0];
    if (!url) {
      api.sendMessage("টিকটক লিংক দাও — ব্যবহার: !tiktok <link>", event.threadID);
      return;
    }
    try {
      const res = await axios.get("https://www.tikwm.com/api/", { params: { url } });
      const data = res.data && res.data.data;
      if (!data || !data.play) {
        api.sendMessage("ভিডিও পাওয়া যায়নি — লিংক ঠিক আছে কিনা চেক করো।", event.threadID);
        return;
      }
      const videoStream = await axios.get(data.play, { responseType: "stream" });
      api.sendMessage(
        { body: data.title || "🎬 তোমার ভিডিও", attachment: videoStream.data },
        event.threadID
      );
    } catch (err) {
      console.error("[KHISHA] tiktok command error:", err.message);
      api.sendMessage("ডাউনলোড করতে ব্যর্থ হয়েছি।", event.threadID);
    }
  },
};
