module.exports.config = {
  name: "help",
  version: "1.1.0",
  hasPermssion: 0,
  credits: "Mithunroy",
  description: "সব কমান্ডের লিস্ট দেখায়",
  usages: "help [commandName]",
  cooldowns: 3
};

module.exports.run = async function ({ ctx, args }) {
  const prefix = global.config.prefix || "/";

  if (args[0]) {
    const cmd = global.commands.get(args[0].toLowerCase());
    if (!cmd) return ctx.reply("এই নামে কোনো কমান্ড নেই।");

    return ctx.reply(
      `📌 ${cmd.config.name}\n` +
      `বিবরণ: ${cmd.config.description || "নেই"}\n` +
      `ব্যবহার: ${prefix}${cmd.config.usages || cmd.config.name}\n` +
      `ভার্সন: ${cmd.config.version || "1.0.0"}`
    );
  }

  let msg = `📋 মোট কমান্ড: ${global.commands.size}\n\n`;
  for (const [name, cmd] of global.commands) {
    msg += `• ${prefix}${name} — ${cmd.config.description || ""}\n`;
  }
  msg += `\nবিস্তারিত জানতে: ${prefix}help <commandName>`;

  return ctx.reply(msg);
};
