require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const http = require("http");

// ── Keep-alive HTTP server (required by some hosts) ──────────────────────────
const PORT = process.env.PORT || 3000;
http.createServer((_, res) => { res.writeHead(200); res.end("ok"); }).listen(PORT);

// ── Rules text ────────────────────────────────────────────────────────────────
const RULES_TEXT = `**MINOR OFFENSES** *(10 minute mute)*\n - Spamming (4 or more messages containing the same message + workarounds are still mutable)\n - Chat flooding (flooding the chat with pictures, messages or emojis)\n - Toxic behavior (excessive toxicity towards another person)\n\n**MEDIUM OFFENSES**\n - Spam pinging staff *(30 minutes mute)*\n - Encouraging self harm / Threats or acts of violence *(30 minutes mute)*\n - Mute evading *(double the original mute)*\n - Unauthorized links (any link unless given permission) *(30 minutes mute)*\n - Slur bypass (saying words similar to slurs - eg. saying maggot in the meaning of the f slur) *(1 hour + warning)* (BLACKLISTABLE)\n - Slurs (hard-r or any kind of slurs) *(1 hour mute + warning)* - (BLACKLISTABLE)\n - Racism/Homophobia *(1 hour mute + warning)* (BLACKLISTABLE)\n\n**MAJOR OFFENSES** *(PERMANENT BAN + BLACKLIST)*\n - NSFW\n - Doxxing\n - Ban evading / Alting\n - Scheming *(only blacklistable)*\n - Framing *(only blacklistable)*\n - Advertising (including in dms) *(only bannable)*\n\n**IN-GAME RULES** *(Temporary to permanent bans)*\n - Package abusing (eg. small avatars / double korblox) *(3 day ban after given warning)*\n - Bug abusing (abusing a bug inside the game) *(3 day ban after given warning)*\n - Exploiter association (Helping or having an exploiter added) *(7 day ban)*\n - Alting / Ban evading (even if temporary) *(Permanent)*\n - Exploting / Injecting *(Permanent)*\n\n**PRICES FOR UNBANS / UNBLACKLISTS**\n - In-game unban - **500 robux** (in-game staff+ may sell)\n - Discord unban - **350 robux** (in-game staff+ may sell)\n - Unblacklist - **1000 robux** (manager+ may sell)\n - Unblacklist + star back - **1k + 1k per star** (manager+ may sell)\n\n||@everyone||\n\nDISCORD TOS & TERMS:\nhttps://discordapp.com/terms\nhttps://discordapp.com/guidelines\n\nIf you have any rule-related question please ask me (ask directly or I will not answer)\n\n**(RULES ARE SUBJECT TO CHANGE)**`;

// ── Bot client ────────────────────────────────────────────────────────────────
const token = process.env.RULES_BOT_TOKEN;
if (!token) { console.error("[ERROR] RULES_BOT_TOKEN not set. Exiting."); process.exit(1); }

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
  ],
});

// ── Ready ─────────────────────────────────────────────────────────────────────
client.once("ready", async () => {
  console.log(`[INFO] Rules bot ready: ${client.user?.tag}`);

  const channelId = process.env.RULES_CHANNEL_ID;
  if (!channelId) {
    console.warn("[WARN] RULES_CHANNEL_ID not set — bot online but will not post.");
    return;
  }

  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel) {
    console.warn(`[WARN] Channel ${channelId} not found.`);
    return;
  }

  if (process.env.RULES_MESSAGE_POSTED === "true") {
    console.log("[INFO] RULES_MESSAGE_POSTED is set — skipping re-post.");
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle("Official Rules & Guidelines")
    .setDescription(RULES_TEXT)
    .setColor(0x5865f2);

  await channel
    .send({ embeds: [embed], allowedMentions: { parse: ["everyone"] } })
    .then(() => console.log("[INFO] Rules posted! Set RULES_MESSAGE_POSTED=true to prevent re-posting on restart."))
    .catch(err => console.error("[ERROR] Failed to post rules:", err.message));
});

// ── Login ─────────────────────────────────────────────────────────────────────
client.login(token).catch(err => {
  console.error("[ERROR] Login failed:", err.message);
  process.exit(1);
});
