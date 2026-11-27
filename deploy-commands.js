require("dotenv").config();
const { REST, Routes, SlashCommandBuilder } = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("panel")
    .setDescription("Zobrazí panel příchodu a odchodu (BOSS)"),
  new SlashCommandBuilder()
    .setName("sluzba")
    .setDescription("Zobrazí členy, kteří jsou právě ve službě"),
  new SlashCommandBuilder()
    .setName("historie")
    .setDescription("Zobrazí posledních 10 služeb člena")
    .addUserOption(o => o.setName("clen").setDescription("Člen").setRequired(true)),
  new SlashCommandBuilder()
    .setName("statistiky")
    .setDescription("Zobrazí souhrn odslouženého času"),
  new SlashCommandBuilder()
    .setName("reset")
    .setDescription("Resetuje evidenci člena (BOSS)")
    .addUserOption(o => o.setName("clen").setDescription("Člen").setRequired(true)),
  new SlashCommandBuilder()
    .setName("vymazat")
    .setDescription("Smaže evidenci člena (BOSS)")
    .addUserOption(o => o.setName("clen").setDescription("Člen").setRequired(true))
].map(c => c.toJSON());

async function main() {
  const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
  if (!DISCORD_TOKEN || !CLIENT_ID || !GUILD_ID) {
    throw new Error("Doplň DISCORD_TOKEN, CLIENT_ID a GUILD_ID v souboru .env");
  }
  const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
  console.log("Slash příkazy byly zaregistrovány.");
}
main().catch(err => { console.error(err); process.exit(1); });