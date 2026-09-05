const { isGroup } = require("../handlers/commandHandler");

module.exports.config = {
  name: "group",
  version: "1.0.0",
  hasPermssion: 2,
  credits: "Mithunroy",
  description: "গ্রুপ তথ্য দেখা ও restriction ম্যানেজ করা",
  usages: "info/allow/disallow/restrict-on/restrict-off",
  cooldowns: 3
};

module.exports.run = async function ({ ctx, args }) {
  const gs = global.config.groupSettings;
  const input = (args[0] || "").toLowerCase();

  if (input === "info") {
    if (!isGroup(ctx)) return ctx.reply("এটা শুধু group-এ ব্যবহার করুন।");
    return ctx.reply(
      `📍 Group: ${ctx.chat.title}\n🆔 ID: ${ctx.chat.id}\n👥 Type: ${ctx.chat.type}`
    );
  }

  if (input === "allow") {
    if (!isGroup(ctx)) return ctx.reply("এই group-এ গিয়ে কমান্ডটি চালান।");
    const id = String(ctx.chat.id);
    if (!gs.allowedGroups.includes(id)) {
      gs.allowedGroups.push(id);
      global.saveConfig();
    }
    return ctx.reply(`✅ এই গ্রুপ অনুমোদিত লিস্টে যোগ হলো: ${id}`);
  }

  if (input === "disallow") {
    if (!isGroup(ctx)) return ctx.reply("এই group-এ গিয়ে কমান্ডটি চালান।");
    const id = String(ctx.chat.id);
    gs.allowedGroups = gs.allowedGroups.filter(g => g !== id);
    global.saveConfig();
    return ctx.reply(`❌ এই গ্রুপ অনুমোদিত লিস্ট থেকে বাদ গেলো: ${id}`);
  }

  if (input === "restrict-on") {
    gs.restrictToAllowedGroups = true;
    global.saveConfig();
    return ctx.reply("🔒 এখন থেকে শুধু অনুমোদিত group-এ বট কাজ করবে।");
  }

  if (input === "restrict-off") {
    gs.restrictToAllowedGroups = false;
    global.saveConfig();
    return ctx.reply("🔓 এখন সব group-এ বট কাজ করবে।");
  }

  return ctx.reply(
    "group info\ngroup allow\ngroup disallow\ngroup restrict-on\ngroup restrict-off"
  );
};
