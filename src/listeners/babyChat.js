const { getReply } = require("../utils/teach");
const { pickFallback } = require("../utils/chatReplies");

// "baby hi", "bot kemon acho", "বট ..." — must be the first word of the message.
const WAKE_REGEX = /^(baby|bby|bot|বট)(\s+|$)/i;

// IDs of messages this listener sent, so replying to one of them continues the chat.
const botMessageIDs = new Set();
function remember(id) {
  botMessageIDs.add(id);
  if (botMessageIDs.size > 500) botMessageIDs.delete(botMessageIDs.values().next().value);
}

function answer(api, event, text) {
  const reply = getReply(text) || pickFallback();
  api.sendMessage(
    reply,
    event.threadID,
    (err, info) => {
      if (!err && info && info.messageID) remember(info.messageID);
    },
    event.messageID
  );
}

module.exports = {
  onMessage: async ({ api, event }) => {
    const body = event.body ? event.body.toLowerCase().trim() : "";
    if (!body) return false;

    // 1) Someone replied to one of the bot's chat messages -> keep the conversation going.
    if (
      event.type === "message_reply" &&
      event.messageReply &&
      botMessageIDs.has(event.messageReply.messageID)
    ) {
      if (!isNaN(body)) return false; // ignore plain numbers
      answer(api, event, body);
      return true;
    }

    // 2) Wake word at the start of the message.
    const match = body.match(WAKE_REGEX);
    if (!match) return false;

    const rest = body.slice(match[0].length).trim();
    answer(api, event, rest);
    return true; // handled — skip prefix-command routing for this message
  },
};
