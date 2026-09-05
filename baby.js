const babyApi = require("../lib/babyApi");
const randomMsgs = require("../lib/babyMessages");

module.exports.config = {
  name: "baby",
  version: "6.9.9",
  credits: " ( Mithunroy)",
  cooldowns: 0,
  hasPermssion: 0,
  description: "better than all sim simi",
  commandCategory: "chat",
  usages:
    "[anyMessage] OR\nteach [YourMessage] - [Reply1], [Reply2]... OR\n" +
    "remove [YourMessage] OR\nrm [YourMessage] - [indexNumber] OR\n" +
    "msg [YourMessage] OR\nlist OR\nlist all OR\nedit [YourMessage] - [NewMessage]"
};

module.exports.run = async function ({ ctx, args }) {
  try {
    const input = args.join(" ").toLowerCase();
    const uid = ctx.from.id;

    if (!args[0]) {
      const ran = ["Bolo baby", "hum", "type help baby", "type /baby hi"];
      return ctx.reply(ran[Math.floor(Math.random() * ran.length)]);
    }

    if (args[0] === "remove") {
      const target = input.replace("remove ", "");
      const res = await babyApi.removeMsg(target, uid);
      return ctx.reply(res.message);
    }

    if (args[0] === "rm" && input.includes("-")) {
      const [msg, idx] = input.replace("rm ", "").split(" - ");
      const res = await babyApi.removeIndex(msg, idx);
      return ctx.reply(res.message);
    }

    if (args[0] === "list") {
      if (args[1] === "all") {
        const res = await babyApi.listAll();
        const data = res.teacher.teacherList;

        const teachers = await Promise.all(
          data.map(async (item) => {
            const number = Object.keys(item)[0];
            const value = item[number];
            let name = "unknown";
            try {
              const chat = await ctx.telegram.getChat(number);
              name = chat.first_name || chat.username || "unknown";
            } catch {}
            return { name, value };
          })
        );

        teachers.sort((a, b) => b.value - a.value);
        const output = teachers
          .map((t, i) => `${i + 1}/ ${t.name}: ${t.value}`)
          .join("\n");

        return ctx.reply(`Total Teach = ${res.length}\n\n👑 | List of Teachers of baby\n${output}`);
      }

      const res = await babyApi.listAll();
      return ctx.reply(`Total Teach = ${res.length}`);
    }

    if (args[0] === "msg" || args[0] === "message") {
      const target = input.replace(/^msg |^message /, "");
      const res = await babyApi.listMsg(target);
      return ctx.reply(`Message ${target} = ${res.data}`);
    }

    if (args[0] === "edit") {
      const parts = input.split(" - ");
      const newReply = parts[1];
      if (!newReply || newReply.length < 2) {
        return ctx.reply("❌ | Invalid format! Use edit [YourMessage] - [NewReply]");
      }
      const res = await babyApi.editMsg(args[1], newReply);
      return ctx.reply(`changed ${res.message}`);
    }

    if (args[0] === "teach" && args[1] !== "react") {
      const parts = input.split(" - ");
      const final = parts[0].replace("teach ", "");
      const reply = parts[1];
      if (!reply || reply.length < 2) {
        return ctx.reply(
          "❌ | Invalid format! Use [YourMessage] - [Reply1], [Reply2]... OR remove [YourMessage] OR list OR edit [YourMessage] - [NewReply]"
        );
      }
      const res = await babyApi.teach(final, reply, uid);
      let name = "unknown";
      try {
        const chat = await ctx.telegram.getChat(res.teacher);
        name = chat.first_name || chat.username || "unknown";
      } catch {}
      return ctx.reply(`✅ Replies added ${res.message}\nTeacher: ${name}\nTeachs: ${res.teachs}`);
    }

    if (args[0] === "teach" && args[1] === "react") {
      const parts = input.split(" - ");
      const final = parts[0].replace("teach react ", "");
      const reactList = parts[1];
      if (!reactList || reactList.length < 2) {
        return ctx.reply(
          "❌ | Invalid format! Use [teach] [react] [YourMessage] - [react1], [react2]..."
        );
      }
      const res = await babyApi.teachReact(final, reactList);
      return ctx.reply(`✅ Replies added ${res.message}`);
    }

    if (
      ["amar name ki", "amr nam ki", "amar nam ki", "amr name ki"].some((p) =>
        input.includes(p)
      )
    ) {
      const reply = await babyApi.chatIntro("amar name ki", uid);
      return ctx.reply(reply);
    }

    const reply = await babyApi.chat(input, uid);
    return ctx.reply(reply);
  } catch (e) {
    return ctx.reply(`Error: ${e.message}`);
  }
};
