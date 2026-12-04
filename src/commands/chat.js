const { teach, removeTrigger, removeAt, editTrigger, listTriggers, getAll, getReply } = require("../utils/teach");
const { pickFallback } = require("../utils/chatReplies");

function splitReplies(text) {
  return text.split(",").map((r) => r.trim()).filter(Boolean);
}

module.exports = {
  meta: {
    name: "chat",
    description: "শেখানো-যায়-এমন চ্যাটবট — !baby <কথা> | teach | msg | list | remove | rm | edit",
    aliases: ["baby", "learn"],
  },
  execute: async ({ api, event, args, config }) => {
    const send = (text) => api.sendMessage(text, event.threadID, undefined, event.messageID);
    const isAdmin = (config.adminIDs || []).includes(event.senderID);
    const sub = (args[0] || "").toLowerCase();
    const rest = args.slice(1).join(" ");

    if (!sub) {
      return send(pickFallback());
    }

    if (sub === "teach") {
      const [trigger, replyText] = rest.split(" - ");
      if (!trigger || !replyText) return send("ফরম্যাট: !baby teach <কথা> - <রিপ্লাই১>, <রিপ্লাই২>");
      const count = teach(trigger, splitReplies(replyText));
      return send(`✅ শেখানো হলো। "${trigger.trim()}"-এর জন্য এখন মোট ${count}টা রিপ্লাই আছে।`);
    }

    if (sub === "msg" || sub === "message") {
      const all = getAll(rest);
      if (all.length === 0) return send("❌ এই কথাটা শেখানো নেই।");
      return send(`"${rest.trim()}":\n` + all.map((r, i) => `${i + 1}. ${r}`).join("\n"));
    }

    if (sub === "list") {
      const triggers = listTriggers();
      return send(
        triggers.length
          ? `📋 শেখানো কথা (${triggers.length}টা):\n${triggers.join(", ")}`
          : "এখনো কিছু শেখানো হয়নি।"
      );
    }

    if (sub === "remove" || sub === "rm" || sub === "edit") {
      if (!isAdmin) return send("এই অপশনটা শুধু অ্যাডমিনদের জন্য।");

      if (sub === "remove") {
        return send(removeTrigger(rest) ? "✅ মুছে ফেলা হয়েছে।" : "❌ এই কথাটা শেখানো নেই।");
      }

      const [trigger, second] = rest.split(" - ");
      if (!trigger || !second) {
        return send(sub === "rm" ? "ফরম্যাট: !baby rm <কথা> - <রিপ্লাই নম্বর>" : "ফরম্যাট: !baby edit <কথা> - <নতুন রিপ্লাই>");
      }

      if (sub === "rm") {
        const removed = removeAt(trigger, second);
        return send(removed ? `✅ মুছে ফেলা হয়েছে: ${removed}` : "❌ ওই নম্বরের রিপ্লাই নেই (msg দিয়ে নম্বর দেখো)।");
      }

      editTrigger(trigger, splitReplies(second));
      return send("✅ পরিবর্তন হয়েছে।");
    }

    // Anything else is just chat: "!baby kemon acho"
    const text = args.join(" ");
    return send(getReply(text) || pickFallback());
  },
};
