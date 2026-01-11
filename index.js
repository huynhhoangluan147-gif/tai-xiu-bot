
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");
const fs = require("fs");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

let data = { users: {}, cau: [] };
if (fs.existsSync("data.json")) {
  data = JSON.parse(fs.readFileSync("data.json"));
}
function save(){ fs.writeFileSync("data.json", JSON.stringify(data,null,2)); }
function getUser(id){
  if(!data.users[id]){
    data.users[id] = { money: 100000, bank: 0, history: [] };
    save();
  }
  return data.users[id];
}

client.once("ready", ()=>{
  console.log("Bot online:", client.user.tag);
});

client.on("messageCreate", async (msg)=>{
  if(msg.author.bot) return;
  const user = getUser(msg.author.id);

  if(msg.content === ".menu"){
    const embed = new EmbedBuilder()
      .setTitle("🎮 MINI GAME MENU")
      .setDescription("Bot Tài Xỉu phong cách MXT")
      .setColor("Blue");
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("tx").setLabel("🎲 Tài Xỉu").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("bank").setLabel("🏦 Bank").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("profile").setLabel("👤 Profile").setStyle(ButtonStyle.Success)
    );
    return msg.channel.send({embeds:[embed], components:[row]});
  }

  if(msg.content === ".money"){
    return msg.reply(`💰 Ví: ${user.money} | 🏦 Bank: ${user.bank}`);
  }

  if(msg.content.startsWith(".bank")){
    const a = msg.content.split(" ");
    const type = a[1]; const amount = parseInt(a[2]);
    if(!["gui","rut"].includes(type)) return msg.reply(".bank gui <tiền> | .bank rut <tiền>");
    if(isNaN(amount)||amount<=0) return msg.reply("Tiền không hợp lệ");
    if(type==="gui"){
      if(amount>user.money) return msg.reply("Không đủ tiền");
      user.money-=amount; user.bank+=amount;
    }else{
      if(amount>user.bank) return msg.reply("Bank không đủ");
      user.bank-=amount; user.money+=amount;
    }
    save(); return msg.reply("✅ Thành công");
  }

  if(msg.content.startsWith(".tx")){
    const a = msg.content.split(" ");
    if(a.length<3) return msg.reply(".tx tai <tiền> | .tx xiu <tiền>");
    const choice = a[1]; const bet = parseInt(a[2]);
    if(!["tai","xiu"].includes(choice)) return msg.reply("Chọn tai hoặc xiu");
    if(isNaN(bet)||bet<=0) return msg.reply("Tiền không hợp lệ");
    if(bet>user.money) return msg.reply("Không đủ tiền");

    const rolling = new EmbedBuilder()
      .setTitle("🎲 TÀI XỈU")
      .setDescription("Đang lắc xúc xắc...")
      .setImage("https://media.tenor.com/7dZQyU6FZ9QAAAAC/dice-roll.gif")
      .setColor("Yellow");
    const sent = await msg.channel.send({embeds:[rolling]});

    const d1 = Math.floor(Math.random()*6)+1;
    const d2 = Math.floor(Math.random()*6)+1;
    const d3 = Math.floor(Math.random()*6)+1;

    setTimeout(()=>{
      sent.edit({embeds:[ new EmbedBuilder().setTitle("🎲 TÀI XỈU").setDescription(`🎲 ${d1} | ? | ?`).setColor("Orange") ]});
    },1000);
    setTimeout(()=>{
      sent.edit({embeds:[ new EmbedBuilder().setTitle("🎲 TÀI XỈU").setDescription(`🎲 ${d1} | ${d2} | ?`).setColor("Orange") ]});
    },2000);
    setTimeout(()=>{
      const sum = d1+d2+d3;
      const result = sum<=10?"xiu":"tai";
      const win = result===choice;
      if(win) user.money+=bet; else user.money-=bet;
      user.history.push({bet,choice,result,time:Date.now()});
      if(user.history.length>10) user.history.shift();
      data.cau.push(result); if(data.cau.length>15) data.cau.shift();
      save();
      sent.edit({embeds:[
        new EmbedBuilder()
          .setTitle("🎲 KẾT QUẢ")
          .setColor(win?"Green":"Red")
          .setDescription(`🎲 ${d1} | ${d2} | ${d3}\n🔢 Tổng: ${sum}\n🏆 ${result.toUpperCase()}\n${win?`✅ Thắng +${bet}`:`❌ Thua -${bet}`}\n💰 Còn: ${user.money}`)
      ]});
    },3000);
  }

  if(msg.content === ".sc"){
    if(data.cau.length===0) return msg.reply("Chưa có dữ liệu");
    return msg.channel.send({
      embeds:[ new EmbedBuilder().setTitle("📊 SOI CẦU").setDescription(data.cau.map(c=>c==="tai"?"🔥 TÀI":"❄️ XỈU").join(" → ")).setColor("Purple") ]
    });
  }

  if(msg.content === ".his"){
    if(user.history.length===0) return msg.reply("Chưa có lịch sử");
    return msg.channel.send({
      embeds:[ new EmbedBuilder().setTitle("🧾 LỊCH SỬ").setDescription(user.history.map(h=>`${h.choice} → ${h.result} | ${h.bet}`).join("\n")) ]
    });
  }
});

client.on("interactionCreate", async (i)=>{
  if(!i.isButton()) return;
  const user = getUser(i.user.id);
  if(i.customId==="profile"){
    return i.reply({embeds:[ new EmbedBuilder().setTitle("👤 PROFILE").setDescription(`💰 Ví: ${user.money}\n🏦 Bank: ${user.bank}`).setColor("Green") ], ephemeral:true});
  }
  if(i.customId==="bank"){
    return i.reply({content:"🏦 Dùng: .bank gui <tiền> | .bank rut <tiền>", ephemeral:true});
  }
  if(i.customId==="tx"){
    return i.reply({content:"🎲 Dùng: .tx tai <tiền> | .tx xiu <tiền>", ephemeral:true});
  }
});

client.login(process.env.TOKEN);
