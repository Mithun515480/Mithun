const { isGroup } = require("../handlers/commandHandler");

module.exports.config = {
  name: "hello",
  version: "1.1.0",
  hasPermssion: 0,
  credits: "Mithunroy",
  description: "বটের সাথে হ্যালো বলুন",
  usages: "hello",
  cooldowns: 3
};

module.exports.run = async function ({ ctx }) {
  const where = isGroup(ctx) ? `গ্রুপ "${ctx.chat.title}"` : "ইনবক্সে";
  return ctx.reply(`হ্যালো, ${ctx.from.first_name}! (${where} থেকে মেসেজ পেলাম) 👋`);
};
