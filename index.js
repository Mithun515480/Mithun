const { Telegraf } = require("telegraf");
const fs = require("fs");
const path = require("path");
const {
  loadCommands,
  hasPermission,
  isGroup,
  isAllowedGroup
} = require("./handlers/commandHandler");

const CONFIG_PATH = path.join(__dirname, "config.json");
global.config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));

// টোকেন এনভায়রনমেন্ট ভ্যারিয়েবল থেকেও নেওয়া যায় (Render-এ deploy করলে এটাই ভালো)
const BOT_TOKEN = process.env.BOT_TOKEN || global.config.botToken;

if (!BOT_TOKEN || BOT_TOKEN === "YOUR_BOT_TOKEN_HERE") {
  console.log("❌ config.json এ botToken বসান অথবা BOT_TOKEN env variable সেট করুন");
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);
global.commands = loadCommands(path.join(__dirname, "commands"));

const babyApi = require("./lib/babyApi");
const babyMsgs = require("./lib/babyMessages");
const BABY_TRIGGERS = ["baby", "bby", "bot", "বট"];

let BOT_ID = null; // নিজের bot id (reply-continuation চেক করতে লাগবে)

function saveConfig() {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(global.config, null, 2));
  } catch (err) {
    console.log("Config save failed:", err.message);
  }
}
global.saveConfig = saveConfig;

// bot নিজে group-এ যোগ হলে লগ রাখা (ঐচ্ছিক)
bot.on("my_chat_member", (ctx) => {
  const status = ctx.myChatMember?.new_chat_member?.status;
  if (status === "member" || status === "administrator") {
    console.log(`➕ Bot added to group: ${ctx.chat.title} (${ctx.chat.id})`);
  }
});

// সব টেক্সট মেসেজ (inbox + group উভয় জায়গা থেকে) এখানে আসে
bot.on("text", async (ctx) => {
  const text = ctx.message.text.trim();
  const prefix = global.config.prefix || "/";

  if (!text.startsWith(prefix)) {
    // ১. বটের নিজের কোনো মেসেজে reply করলে — কথোপকথন চালিয়ে যাওয়া (baby handleReply)
    const replyTo = ctx.message.reply_to_message;
    if (replyTo && BOT_ID && replyTo.from?.id === BOT_ID) {
      try {
        const reply = await babyApi.chat(text, ctx.from.id);
        return ctx.reply(reply);
      } catch (e) {
        return ctx.reply(`Error: ${e.message}`);
      }
    }

    // ২. prefix ছাড়া baby/bby/bot/বট দিয়ে শুরু হওয়া মেসেজ (baby handleEvent)
    const lower = text.toLowerCase();
    const trigger = BABY_TRIGGERS.find((t) => lower.startsWith(t));
    if (trigger) {
      const rest = text.replace(new RegExp(`^${trigger}\\s*`, "i"), "").trim();
      if (!rest) {
        return ctx.reply(babyMsgs[Math.floor(Math.random() * babyMsgs.length)]);
      }
      try {
        const reply = await babyApi.chat(rest, ctx.from.id);
        return ctx.reply(reply);
      } catch (e) {
        return ctx.reply(`Error: ${e.message}`);
      }
    }

    return;
  }

  // group হলে command-এর সাথে @botusername থাকতে পারে (যেমন /help@mybot)
  // — সেটা বাদ দিয়ে শুধু কমান্ড নাম নেওয়া হচ্ছে
  const rawArgs = text.slice(prefix.length).split(/\s+/);
  let commandName = rawArgs.shift().toLowerCase();
  if (commandName.includes("@")) commandName = commandName.split("@")[0];
  const args = rawArgs;

  const command = global.commands.get(commandName);
  if (!command) return;

  // group-restriction: নির্দিষ্ট group-এ সীমাবদ্ধ রাখতে চাইলে
  if (isGroup(ctx) && !isAllowedGroup(ctx)) {
    return; // অনুমোদিত না এমন group-এ চুপচাপ ইগনোর করবে
  }

  // whitelist mode চেক (inbox আর group উভয় জায়গায় প্রযোজ্য)
  const wl = global.config.whiteListMode;
  if (wl?.enable && !wl.whiteListIds.includes(String(ctx.from.id))) {
    const admins = (global.config.adminIds || []).map(String);
    if (!admins.includes(String(ctx.from.id))) {
      return ctx.reply("⛔ আপনি হোয়াইটলিস্টে নেই।");
    }
  }

  // permission check
  const requiredLevel = command.config.hasPermssion || 0;
  if (requiredLevel > 0 && !hasPermission(ctx, requiredLevel)) {
    return ctx.reply("⛔ এই কমান্ড চালানোর অনুমতি আপনার নেই।");
  }

  try {
    await command.run({ bot, ctx, args, config: command.config });
  } catch (err) {
    console.log(`Error in command "${commandName}":`, err);
    ctx.reply("⚠️ কমান্ড চালাতে সমস্যা হয়েছে।");
  }
});

bot.telegram.getMe().then((me) => {
  BOT_ID = me.id;
});

bot.launch().then(() => {
  console.log("🤖 বট চালু হয়েছে! (inbox + group উভয় জায়গায় সক্রিয়, baby chat সক্রিয়)");
});

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
