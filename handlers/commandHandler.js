const fs = require("fs");
const path = require("path");

function loadCommands(commandsDir) {
  const commands = new Map();
  const files = fs.readdirSync(commandsDir).filter(f => f.endsWith(".js"));

  for (const file of files) {
    try {
      const command = require(path.join(commandsDir, file));
      if (!command.config || !command.config.name || !command.run) {
        console.log(`⚠️  Skipped ${file}: missing config.name or run()`);
        continue;
      }
      commands.set(command.config.name.toLowerCase(), command);
      console.log(`✅ Loaded command: ${command.config.name}`);
    } catch (err) {
      console.log(`❌ Failed to load ${file}:`, err.message);
    }
  }
  return commands;
}

function getUID(ctx, args) {
  if (ctx.message?.reply_to_message) {
    return String(ctx.message.reply_to_message.from.id);
  }

  const entities = ctx.message?.entities || [];
  const mention = entities.find(e => e.type === "text_mention");
  if (mention) return String(mention.user.id);

  if (args[0] && /^\d+$/.test(args[0])) return args[0];

  return null;
}

function getChatType(ctx) {
  return ctx.chat?.type;
}

function isPrivate(ctx) {
  return getChatType(ctx) === "private";
}

function isGroup(ctx) {
  const t = getChatType(ctx);
  return t === "group" || t === "supergroup";
}

function hasPermission(ctx, level = 0) {
  const userId = String(ctx.from.id);
  const admins = (global.config.adminIds || []).map(String);

  if (level === 0) return true;
  return admins.includes(userId);
}

function isAllowedGroup(ctx) {
  const gs = global.config.groupSettings || {};
  if (!gs.restrictToAllowedGroups) return true;

  const chatId = String(ctx.chat.id);
  return (gs.allowedGroups || []).map(String).includes(chatId);
}

module.exports = {
  loadCommands,
  getUID,
  getChatType,
  isPrivate,
  isGroup,
  hasPermission,
  isAllowedGroup
};
