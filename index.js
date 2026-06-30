require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const http = require("http");

// ── Keep-alive HTTP server (required by some hosts) ──────────────────────────
const PORT = process.env.PORT || 3000;
http.createServer((_, res) => { res.writeHead(200); res.end("ok"); }).listen(PORT);

// ── Rules text ────────────────────────────────────────────────────────────────
const RULES_TEXT = `**MINOR OFFENSES** *(10 minute mute)*
 - Spamming (4 or more messages containing the same message + workarounds are still mutable)
 - Chat flooding (flooding the chat with pictures, messages or emojis)
 - Toxic behavior (excessive toxicity towards another person)

**MEDIUM OFFENSES**
 - Spam pinging staff *(30 minutes mute)*
 - Encouraging self harm / Threats or acts of violence *(30 minutes mute)*
 - Mute evading *(double the original mute)*
 - Unauthorized links (any link unless given permission) *(30 minutes mute)*
 - Slur bypass (saying words similar to slurs - eg. saying maggot in the meaning of the f slur) *(1 hour + warning)* (BLACKLISTABLE)
 - Slurs (hard-r or any kind of slurs) *(1 hour mute + warning)* - (BLACKLISTABLE)
 - Racism/Homophobia *(1 hour mute + warning)* (BLACKLISTABLE)

**MAJOR OFFENSES** *(PERMANENT BAN + BLACKLIST)*
 - NSFW
 - Doxxing
 - Ban evading / Alting
 - Scheming *(only blacklistable)*
 - Framing *(only blacklistable)*
 - Advertising (including in dms) *(only bannable)*

**IN-GAME RULES** *(Temporary to permanent bans)*
 - Package abusing (eg. small avatars / double korblox) *(3 day ban after given warning)*
 - Bug abusing (abusing a bug inside the game) *(3 day ban after given warning)*
 - Exploiter association (Helping or having an exploiter added) *(7 day ban)*
 - Alting / Ban evading (even if temporary) *(Permanent)*
 - Exploting / Injecting *(Permanent)*

**PRICES FOR UNBANS / UNBLACKLISTS**
 - In-game unban - **500 robux** (in-game staff+ may sell)
 - Discord unban - **350 robux** (in-game staff+ may sell)
 - Unblacklist - **1000 robux** (manager+ may sell)
 - Unblacklist + star back - **1k + 1k per star** (manager+ may sell)

||@everyone||

DISCORD TOS & TERMS:
https://discordapp.com/terms
https://discordapp.com/guidelines

If you have any rule-related question please ask me (ask directly or I will not answer)

**(RULES ARE SUBJECT TO CHANGE)**`;

// ── Bot startup ───────────────────────────────────────────────────────────────
const token = process.env.RULES_BOT_TOKEN;
if (!token) { console.error("[ERROR] RULES_BOT_TOKEN not set. Exiting."); process.exit(1); }

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});

client.once("ready", async () => {
  console.log(`[INFO] Rules bot ready: ${client.user?.tag}`);

  const channelId     = process.env.RULES_CHANNEL_ID;
  const alreadyPosted = process.env.RULES_MESSAGE_POSTED;

  if (!channelId) {
    console.warn("[WARN] RULES_CHANNEL_ID not set — bot online but will not post.");
    return;
  }

  if (alreadyPosted === "true") {
    console.log("[INFO] Rules already posted (RULES_MESSAGE_POSTED=true). Skipping.");
    return;
  }

  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel) {
    console.warn(`[WARN] Channel ${channelId} not found.`);
    return;
  }

  const embed = new EmbedBuilder()
    .setTitle("Official Rules & Guidelines")
    .setDescription(RULES_TEXT)
    .setColor(0x5865f2);

  await channel.send({ embeds: [embed], allowedMentions: { parse: ["everyone"] } })
    .then(() => {
      console.log("[INFO] Rules posted! Set RULES_MESSAGE_POSTED=true in your env vars to prevent re-posting on restart.");
    })
    .catch(err => console.error("[ERROR] Failed to post rules:", err.message));
});

client.login(token).catch(err => {
  console.error("[ERROR] Login failed:", err.message);
  process.exit(1);
});
