# Telegram Bot Framework (GoatBot-style) — Inbox + Group সাপোর্ট

## সেটআপ

1. **ডিপেন্ডেন্সি ইনস্টল করুন:**
   ```bash
   npm install
   ```

2. **টোকেন বসান:**
   - `config.json` এ `botToken` এর জায়গায় BotFather থেকে পাওয়া টোকেন বসান
   - অথবা Render-এ deploy করলে `BOT_TOKEN` নামে Environment Variable সেট করুন (নিরাপদ)

3. **অ্যাডমিন আইডি সেট করুন:**
   - `config.json` এর `adminIds` অ্যারেতে নিজের টেলিগ্রাম numeric ID বসান
   - নিজের ID জানতে `@userinfobot` কে মেসেজ দিন

4. **⚠️ Group-এ কাজ করানোর জন্য জরুরি ধাপ — Privacy Mode বন্ধ করা:**
   - `@BotFather` কে মেসেজ দিন → `/mybots` → বট সিলেক্ট করুন
   - **Bot Settings** → **Group Privacy** → **Turn off**
   - এটা বন্ধ না করলে group-এর সব মেসেজ বট দেখতে পাবে না (শুধু reply/mention করা মেসেজ দেখবে)
   - **নোট:** এই ফ্রেমওয়ার্ক শুধু `/command` স্টাইল কমান্ডে চলে, তাই privacy mode অন থাকলেও কমান্ডগুলো ঠিকই কাজ করবে। AI auto-reply (non-command মেসেজে সাড়া) বানাতে চাইলে privacy off করা জরুরি।

5. **চালান:**
   ```bash
   npm start
   ```

## Inbox vs Group — কী কাজ করে

| ফিচার | Inbox (private) | Group |
|---|---|---|
| `/command` চালানো | ✅ | ✅ (privacy mode যাই থাক না কেন) |
| Reply-ভিত্তিক UID বের করা (`wlt add`) | N/A | ✅ |
| `ctx.chat.title` | নেই | ✅ |
| নির্দিষ্ট group-এ সীমাবদ্ধ রাখা | N/A | ✅ (`group restrict-on`) |

## গ্রুপ ম্যানেজমেন্ট কমান্ড (`group.js`)

- `/group info` — বর্তমান group-এর নাম ও ID দেখায় (allowedGroups-এ যোগ করতে ID লাগবে)
- `/group allow` — বর্তমান group-কে অনুমোদিত লিস্টে যোগ করে
- `/group disallow` — বাদ দেয়
- `/group restrict-on` — শুধু অনুমোদিত group-এ বট চলবে
- `/group restrict-off` — সব group-এ চলবে (ডিফল্ট)

## নতুন কমান্ড যোগ করা

`commands/` ফোল্ডারে নতুন `.js` ফাইল বানান:

```js
const { isGroup, isPrivate } = require("../handlers/commandHandler");

module.exports.config = {
  name: "commandname",
  hasPermssion: 0,   // 0 = সবাই, 1/2 = শুধু অ্যাডমিন
  description: "...",
  usages: "commandname",
};

module.exports.run = async function ({ ctx, args, bot }) {
  if (isGroup(ctx)) {
    // group-স্পেসিফিক লজিক
  }
  return ctx.reply("রেসপন্স");
};
```

বট রিস্টার্ট করলেই নতুন কমান্ড অটো-লোড হয়ে যাবে।

## Baby চ্যাট কমান্ড (`baby.js`)

Messenger বটের জনপ্রিয় "baby" (SimSimi-স্টাইল) কমান্ড পোর্ট করা হয়েছে — একই বহিরাগত API ব্যবহার করে (`lib/babyApi.js`)।

- `/baby [কিছু লিখুন]` — ফ্রি-ফর্ম চ্যাট রিপ্লাই
- `/baby teach [কথা] - [রিপ্লাই১], [রিপ্লাই২]...` — বটকে নতুন উত্তর শেখানো
- `/baby remove [কথা]` — শেখানো এন্ট্রি মুছে ফেলা
- `/baby rm [কথা] - [ইনডেক্স]` — নির্দিষ্ট একটা রিপ্লাই মুছে ফেলা
- `/baby edit [কথা] - [নতুন রিপ্লাই]` — এডিট করা
- `/baby list` / `/baby list all` — মোট শেখানো সংখ্যা / টিচার লিস্ট
- `/baby msg [কথা]` — নির্দিষ্ট কথার সেভ করা রিপ্লাই দেখা

**Prefix ছাড়া ট্রিগার (`baby`/`bby`/`bot`/`বট` দিয়ে শুরু করলে):**
- শুধু "বট" লিখলে — র‍্যান্ডম মজার রিপ্লাই (মূল Messenger বটের মেসেজ লিস্ট থেকে)
- "বট তুমি কেমন আছো" লিখলে — বাকি অংশ API-তে পাঠিয়ে চ্যাট রিপ্লাই
- ⚠️ **এটা group-এ কাজ করতে হলে Group Privacy বন্ধ করা আবশ্যক** (উপরের ধাপ ৪ দেখুন) — কারণ এটা non-command মেসেজ

**Reply-continuation:**
বটের কোনো baby-রিপ্লাইতে সরাসরি reply দিলে কথোপকথন চালিয়ে যাওয়া যায় (prefix ছাড়াই)।

## Render-এ Deploy

- **Polling mode** (`bot.launch()`, বর্তমান কোড): সহজ কিন্তু Render free tier sleep হলে বট বন্ধ হয়ে যাবে
- **Webhook mode**: বেশি স্টেবল, Express server ও পাবলিক URL লাগবে — চাইলে এই ভার্সনও বানিয়ে দিতে পারি

## মেসেঞ্জার বট থেকে পার্থক্য

| Messenger (GoatBot) | Telegram (এই ফ্রেমওয়ার্ক) |
|---|---|
| `api.sendMessage(msg, threadID)` | `ctx.reply(msg)` |
| `event.senderID` | `ctx.from.id` |
| `event.threadID` | `ctx.chat.id` |
| `event.isGroup` | `isGroup(ctx)` (হেল্পার ফাংশন) |
| `event.messageReply` | `ctx.message.reply_to_message` |
| `event.mentions` | `ctx.message.entities` (type: text_mention) |
| `global.config` (config.json) | একই প্যাটার্ন |
