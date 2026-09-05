const { getUID } = require("../handlers/commandHandler");

module.exports.config = {
  name: "wlt",
  version: "1.1.0",
  hasPermssion: 2,
  credits: "Mithunroy",
  description: "Whitelist system full control",
  usages: "on/off/add/remove/list",
  cooldowns: 3
};

module.exports.run = async function ({ ctx, args }) {
  const wl = global.config.whiteListMode;
  const input = (args[0] || "").toLowerCase();

  if (input === "on") {
    wl.enable = true;
    global.saveConfig();
    return ctx.reply("wlt on");
  }

  if (input === "off") {
    wl.enable = false;
    global.saveConfig();
    return ctx.reply("wlt off");
  }

  if (input === "add") {
    const uid = getUID(ctx, args.slice(1));
    if (!uid) return ctx.reply("Reply / mention / UID দিন");

    if (!wl.whiteListIds.includes(uid)) {
      wl.whiteListIds.push(uid);
      global.saveConfig();
    }
    return ctx.reply(`Added: ${uid}`);
  }

  if (input === "remove") {
    const uid = getUID(ctx, args.slice(1));
    if (!uid) return ctx.reply("Reply / mention / UID দিন");

    wl.whiteListIds = wl.whiteListIds.filter(id => id !== uid);
    global.saveConfig();
    return ctx.reply(`Removed: ${uid}`);
  }

  if (input === "list") {
    if (!wl.whiteListIds.length) return ctx.reply("Whitelist empty");

    let msg = "Whitelist Users:\n";
    wl.whiteListIds.forEach((id, i) => {
      msg += `${i + 1}. ${id}\n`;
    });
    return ctx.reply(msg.trim());
  }

  return ctx.reply(
    "wlt on\nwlt off\nwlt add (reply/mention/uid)\nwlt remove (reply/mention/uid)\nwlt list"
  );
};
