const { loadCommandRegistry } = require("../loader");

module.exports = {
  meta: {
    name: "help",
    description: "সব কমান্ডের তালিকা দেখায়",
    aliases: ["cmds", "commands"],
  },
  execute: async ({ api, event, config, commandsDir }) => {
    const registry = loadCommandRegistry(commandsDir);
    const prefix = config.prefix || "!";
    const seen = new Set();

    let msg = `📋 ${config.botName || "Khisha Bot"} — কমান্ড লিস্ট:\n\n`;
    for (const [, command] of registry) {
      if (seen.has(command.meta.name)) continue;
      seen.add(command.meta.name);
      msg += `${prefix}${command.meta.name} — ${command.meta.description || "কোনো বিবরণ নেই"}\n`;
    }
    msg += `\n👑 Created by ${config.creator || "Mithun"}`;
    api.sendMessage(msg, event.threadID);
  },
};
