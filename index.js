require("dotenv").config();
const {
  Client, GatewayIntentBits, Events, EmbedBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle
} = require("discord.js");
const Database = require("better-sqlite3");

const { DISCORD_TOKEN, LOG_CHANNEL_ID } = process.env;
if (!DISCORD_TOKEN) throw new Error("Chybí DISCORD_TOKEN v .env");

const db = new Database("the-black-line.sqlite");
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS active_sessions (
    user_id TEXT PRIMARY KEY,
    started_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    ended_at INTEGER NOT NULL,
    duration_ms INTEGER NOT NULL
  );
`);

const getActive = db.prepare("SELECT * FROM active_sessions WHERE user_id = ?");
const startSession = db.prepare("INSERT INTO active_sessions (user_id, started_at) VALUES (?, ?)");
const finishSession = db.prepare("DELETE FROM active_sessions WHERE user_id = ?");
const saveSession = db.prepare("INSERT INTO sessions (user_id, started_at, ended_at, duration_ms) VALUES (?, ?, ?, ?)");
const isBoss = member => member?.roles?.cache?.some(role => role.name.toLowerCase() === "boss");
const fmtDate = ms => new Date(ms).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" });
function duration(ms) {
  const totalMinutes = Math.floor(ms / 60000);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h} h ${m} min`;
}
async function sendLog(guild, message) {
  if (!LOG_CHANNEL_ID) return;
  const channel = await guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
  if (channel?.isTextBased()) channel.send({ content: message }).catch(() => {});
}

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

client.once(Events.ClientReady, c => {
  console.log(`Přihlášen jako ${c.user.tag}`);
  c.user.setActivity("THE BLACK LINE | Evidence služby");
});

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (interaction.isButton()) {
      if (!interaction.inGuild()) return interaction.reply({ content: "Tlačítka fungují pouze na serveru.", ephemeral: true });
      const userId = interaction.user.id;
      const now = Date.now();

      if (interaction.customId === "tbl_arrive") {
        if (getActive.get(userId)) {
          return interaction.reply({ content: "Už jsi ve službě. 🟢", ephemeral: true });
        }
        startSession.run(userId, now);
        await interaction.reply({ content: `🟢 **Příchod zaznamenán** v ${fmtDate(now)}.`, ephemeral: true });
        await sendLog(interaction.guild, `🟢 **PŘÍCHOD** — ${interaction.user} • ${fmtDate(now)}`);
      }

      if (interaction.customId === "tbl_depart") {
        const active = getActive.get(userId);
        if (!active) {
          return interaction.reply({ content: "Nejsi evidovaný/á ve službě.", ephemeral: true });
        }
        const elapsed = Math.max(0, now - active.started_at);
        saveSession.run(userId, active.started_at, now, elapsed);
        finishSession.run(userId);
        await interaction.reply({ content: `🔴 **Odchod zaznamenán** v ${fmtDate(now)}.\nDoba služby: **${duration(elapsed)}**.`, ephemeral: true });
        await sendLog(interaction.guild, `🔴 **ODCHOD** — ${interaction.user} • ${fmtDate(now)} • Doba: ${duration(elapsed)}`);
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;
    const bossOnly = ["panel", "reset", "vymazat"].includes(interaction.commandName);
    if (bossOnly && !isBoss(interaction.member)) {
      return interaction.reply({ content: "⛔ Tento příkaz může použít pouze role **BOSS**.", ephemeral: true });
    }

    const cmd = interaction.commandName;
    if (cmd === "panel") {
      const embed = new EmbedBuilder()
        .setColor(0x171717)
        .setTitle("🖤 THE BLACK LINE")
        .setDescription("**EVIDENCE SLUŽBY**\n\nKlikni na tlačítko podle toho, zda nastupuješ, nebo končíš službu.")
        .addFields(
          { name: "🟢 PŘÍCHOD", value: "Zaznamená začátek služby.", inline: true },
          { name: "🔴 ODCHOD", value: "Ukončí službu a uloží odsloužený čas.", inline: true }
        )
        .setFooter({ text: "THE BLACK LINE • OFFICIAL SYSTEM" });
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("tbl_arrive").setLabel("PŘÍCHOD").setEmoji("🟢").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("tbl_depart").setLabel("ODCHOD").setEmoji("🔴").setStyle(ButtonStyle.Danger)
      );
      return interaction.reply({ embeds: [embed], components: [row] });
    }

    if (cmd === "sluzba") {
      const rows = db.prepare("SELECT user_id, started_at FROM active_sessions ORDER BY started_at ASC").all();
      const description = rows.length
        ? rows.map((r, i) => `**${i + 1}.** <@${r.user_id}> — od ${fmtDate(r.started_at)}`).join("\n")
        : "Momentálně není nikdo ve službě.";
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x202020).setTitle("👥 AKTUÁLNĚ VE SLUŽBĚ").setDescription(description)] });
    }

    if (cmd === "historie") {
      const user = interaction.options.getUser("clen", true);
      const rows = db.prepare("SELECT * FROM sessions WHERE user_id = ? ORDER BY ended_at DESC LIMIT 10").all(user.id);
      const description = rows.length
        ? rows.map(r => `• ${fmtDate(r.started_at)} → ${fmtDate(r.ended_at)} — **${duration(r.duration_ms)}**`).join("\n")
        : "Pro tohoto člena zatím není uložená žádná dokončená služba.";
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x202020).setTitle(`📋 HISTORIE — ${user.username}`).setDescription(description)], ephemeral: true });
    }

    if (cmd === "statistiky") {
      const totals = db.prepare("SELECT user_id, SUM(duration_ms) AS total, COUNT(*) AS count FROM sessions GROUP BY user_id ORDER BY total DESC LIMIT 15").all();
      const description = totals.length
        ? totals.map((r, i) => `**${i + 1}.** <@${r.user_id}> — ${duration(r.total)} (${r.count} služeb)`).join("\n")
        : "Zatím nejsou k dispozici žádné dokončené služby.";
      return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x202020).setTitle("📊 STATISTIKY SLUŽBY").setDescription(description)] });
    }

    if (cmd === "reset" || cmd === "vymazat") {
      const user = interaction.options.getUser("clen", true);
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
      db.prepare("DELETE FROM active_sessions WHERE user_id = ?").run(user.id);
      return interaction.reply({ content: `🗑️ Evidence uživatele **${user.tag}** byla ${cmd === "reset" ? "resetována" : "smazána"} (včetně případné aktivní služby).`, ephemeral: true });
    }
  } catch (error) {
    console.error(error);
    const message = "Nastala chyba. Zkontroluj konzoli bota.";
    if (interaction.isRepliable()) {
      if (interaction.deferred || interaction.replied) await interaction.followUp({ content: message, ephemeral: true }).catch(() => {});
      else await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
    }
  }
});

client.login(DISCORD_TOKEN);