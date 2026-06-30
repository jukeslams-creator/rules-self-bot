require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder, Partials } = require("discord.js");
const http = require("http");

// ── Keep-alive HTTP server (required by some hosts) ──────────────────────────
const PORT = process.env.PORT || 3000;
http.createServer((_, res) => { res.writeHead(200); res.end("ok"); }).listen(PORT);

// ── Rules text ────────────────────────────────────────────────────────────────
const RULES_TEXT = `**MINOR OFFENSES** *(10 minute mute)*\n - Spamming (4 or more messages containing the same message + workarounds are still mutable)\n - Chat flooding (flooding the chat with pictures, messages or emojis)\n - Toxic behavior (excessive toxicity towards another person)\n\n**MEDIUM OFFENSES**\n - Spam pinging staff *(30 minutes mute)*\n - Encouraging self harm / Threats or acts of violence *(30 minutes mute)*\n - Mute evading *(double the original mute)*\n - Unauthorized links (any link unless given permission) *(30 minutes mute)*\n - Slur bypass (saying words similar to slurs - eg. saying maggot in the meaning of the f slur) *(1 hour + warning)* (BLACKLISTABLE)\n - Slurs (hard-r or any kind of slurs) *(1 hour mute + warning)* - (BLACKLISTABLE)\n - Racism/Homophobia *(1 hour mute + warning)* (BLACKLISTABLE)\n\n**MAJOR OFFENSES** *(PERMANENT BAN + BLACKLIST)*\n - NSFW\n - Doxxing\n - Ban evading / Alting\n - Scheming *(only blacklistable)*\n - Framing *(only blacklistable)*\n - Advertising (including in dms) *(only bannable)*\n\n**IN-GAME RULES** *(Temporary to permanent bans)*\n - Package abusing (eg. small avatars / double korblox) *(3 day ban after given warning)*\n - Bug abusing (abusing a bug inside the game) *(3 day ban after given warning)*\n - Exploiter association (Helping or having an exploiter added) *(7 day ban)*\n - Alting / Ban evading (even if temporary) *(Permanent)*\n - Exploting / Injecting *(Permanent)*\n\n**PRICES FOR UNBANS / UNBLACKLISTS**\n - In-game unban - **500 robux** (in-game staff+ may sell)\n - Discord unban - **350 robux** (in-game staff+ may sell)\n - Unblacklist - **1000 robux** (manager+ may sell)\n - Unblacklist + star back - **1k + 1k per star** (manager+ may sell)\n\n||@everyone||\n\nDISCORD TOS & TERMS:\nhttps://discordapp.com/terms\nhttps://discordapp.com/guidelines\n\nIf you have any rule-related question please ask me (ask directly or I will not answer)\n\n**(RULES ARE SUBJECT TO CHANGE)**`;

// ── Devices section (appended to the embed description) ──────────────────────
const DEVICES_TEXT = `\n\n**DEVICES**\n🖥️ PC\n📱 Mobile\n🎮 Console`;

// ── Role / reaction definitions ───────────────────────────────────────────────
// Each entry maps an emoji to a Discord role name.
// The bot reacts with these emojis in order so users know what to click.
const ROLE_DEFINITIONS = [
  { emoji: "⚠️",  name: "Minor Offenses"  },
  { emoji: "🔶",  name: "Medium Offenses" },
  { emoji: "🚫",  name: "Major Offenses"  },
  { emoji: "🎯",  name: "In-Game Rules"   },
  { emoji: "🖥️", name: "Device: PC"      },
  { emoji: "📱",  name: "Device: Mobile"  },
  { emoji: "🎮",  name: "Device: Console" },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Ensure every role in ROLE_DEFINITIONS exists in the guild.
 * Returns a Map<emojiName, Role>.
 */
async function ensureRoles(guild) {
  await guild.roles.fetch(); // populate cache
  const map = new Map();

  for (const def of ROLE_DEFINITIONS) {
    let role = guild.roles.cache.find(r => r.name === def.name);
    if (!role) {
      role = await guild.roles.create({
        name: def.name,
        reason: "Rules bot — auto-created reaction role",
      });
      console.log(`[INFO] Created role: "${def.name}"`);
    } else {
      console.log(`[INFO] Role already exists: "${def.name}"`);
    }
    map.set(def.emoji, role);
  }

  return map;
}

/**
 * React to the rules message with every defined emoji so users can see them.
 */
async function addReactions(message) {
  for (const def of ROLE_DEFINITIONS) {
    await message.react(def.emoji).catch(err =>
      console.warn(`[WARN] Could not react with ${def.emoji}: ${err.message}`)
    );
  }
}

// ── Bot client ────────────────────────────────────────────────────────────────
const token = process.env.RULES_BOT_TOKEN;
if (!token) { console.error("[ERROR] RULES_BOT_TOKEN not set. Exiting."); process.exit(1); }

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMembers,
  ],
  // Partials are required to receive reaction events on messages that were
  // sent before the bot started (i.e. when RULES_MESSAGE_ID is set on restart).
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

// Populated in the "ready" handler; used by both reaction event handlers.
let roleMap = new Map();
// The ID of the rules message we are listening to.
let rulesMessageId = process.env.RULES_MESSAGE_ID || null;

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

  const guild = channel.guild;

  // 1. Ensure all roles exist ─────────────────────────────────────────────────
  roleMap = await ensureRoles(guild);

  // 2. Fetch existing message or post a new one ───────────────────────────────
  let rulesMessage = null;

  if (rulesMessageId) {
    rulesMessage = await channel.messages.fetch(rulesMessageId).catch(() => null);
    if (rulesMessage) {
      console.log(`[INFO] Loaded existing rules message (${rulesMessageId}). Skipping re-post.`);
    } else {
      console.warn("[WARN] RULES_MESSAGE_ID set but message not found — will re-post.");
      rulesMessageId = null;
    }
  }

  if (!rulesMessage) {
    const embed = new EmbedBuilder()
      .setTitle("Official Rules & Guidelines")
      .setDescription(RULES_TEXT + DEVICES_TEXT)
      .setColor(0x5865f2);

    rulesMessage = await channel
      .send({ embeds: [embed], allowedMentions: { parse: ["everyone"] } })
      .catch(err => { console.error("[ERROR] Failed to post rules:", err.message); return null; });

    if (rulesMessage) {
      rulesMessageId = rulesMessage.id;
      console.log(
        "[INFO] Rules posted! To prevent re-posting on restart, set this env var:\n" +
        `       RULES_MESSAGE_ID=${rulesMessageId}`
      );
    }
  }

  // 3. Stamp reactions onto the message ──────────────────────────────────────
  if (rulesMessage) {
    await addReactions(rulesMessage);
  }
});

// ── Reaction added ────────────────────────────────────────────────────────────
client.on("messageReactionAdd", async (reaction, user) => {
  // Ignore the bot's own reactions.
  if (user.bot) return;

  // Resolve partial objects (common after a restart with RULES_MESSAGE_ID set).
  if (reaction.partial) {
    await reaction.fetch().catch(err =>
      console.warn("[WARN] Could not fetch partial reaction:", err.message)
    );
  }

  // Only handle reactions on the rules message.
  if (!rulesMessageId || reaction.message.id !== rulesMessageId) return;

  const emoji = reaction.emoji.name;
  const role  = roleMap.get(emoji);

  if (!role) {
    // Unrecognised emoji — remove it to keep the message tidy.
    await reaction.users.remove(user.id).catch(() => null);
    return;
  }

  const guild  = reaction.message.guild;
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  if (member.roles.cache.has(role.id)) {
    // User already has the role → ping them to let them know.
    await reaction.message.channel
      .send(`${member} you already have the **${role.name}** role!`)
      .catch(err => console.warn("[WARN] Could not send ping:", err.message));
  } else {
    await member.roles.add(role, "Rules reaction — role assigned").catch(err =>
      console.warn(`[WARN] Could not add role "${role.name}":`, err.message)
    );
    console.log(`[INFO] Assigned role "${role.name}" to ${user.tag}`);
  }

  // Remove the user's reaction to reset the button for next time.
  await reaction.users.remove(user.id).catch(() => null);
});

// ── Reaction removed ──────────────────────────────────────────────────────────
client.on("messageReactionRemove", async (reaction, user) => {
  if (user.bot) return;

  if (reaction.partial) {
    await reaction.fetch().catch(err =>
      console.warn("[WARN] Could not fetch partial reaction:", err.message)
    );
  }

  if (!rulesMessageId || reaction.message.id !== rulesMessageId) return;

  const emoji = reaction.emoji.name;
  const role  = roleMap.get(emoji);
  if (!role) return;

  const guild  = reaction.message.guild;
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  if (member.roles.cache.has(role.id)) {
    await member.roles.remove(role, "Rules reaction — role removed").catch(err =>
      console.warn(`[WARN] Could not remove role "${role.name}":`, err.message)
    );
    console.log(`[INFO] Removed role "${role.name}" from ${user.tag}`);
  }
});

// ── Login ─────────────────────────────────────────────────────────────────────
client.login(token).catch(err => {
  console.error("[ERROR] Login failed:", err.message);
  process.exit(1);
});
