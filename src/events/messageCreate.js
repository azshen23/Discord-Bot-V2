const { Events, PermissionFlagsBits } = require("discord.js");
const { TSM_COPYPASTAS, MENTION_RESPONSES } = require("../config/defaults");
const { evaluateTriggers } = require("../utils/triggers");
const { resolvePurgeTarget, purgeChannelMessages } = require("../utils/purge");

function parseLegacyPurgeArgs(content) {
  const parts = content.trim().split(/\s+/).slice(1);
  if (parts.length === 0) return { action: "missing" };

  const arg = parts[0].toLowerCase();
  if (arg === "help") return { action: "help" };
  if (arg === "all") return { action: "purge", preset: "self", count: 100 };
  if (arg === "soul") return { action: "purge", preset: "soul", count: 100 };
  if (arg === "fredboat") return { action: "purge", preset: "fredboat", count: 100 };
  if (arg === "bots") return { action: "purge", preset: "bots", count: 100 };

  if (/^\d+$/.test(arg)) {
    const num = Number.parseInt(arg, 10);
    if (num < 1 || num > 100) return { action: "invalid_num" };
    return { action: "purge", preset: "self", count: num };
  }

  return { action: "unknown" };
}

async function handleLegacyPurge(message, client) {
  const parsed = parseLegacyPurgeArgs(message.content);

  if (parsed.action === "missing") {
    return message.reply("❌ **Command missing** — Type `!purge help` or use `/purge`!");
  }
  if (parsed.action === "help") {
    return message.reply(
      "🧹 **Purge Usage:**\n" +
        "• `!purge <1-100>` — delete my last N messages in this channel\n" +
        "• `!purge all` — delete up to 100 of my messages\n" +
        "• `!purge soul` / `!purge fredboat` / `!purge bots` — purge those bots (requires Manage Messages)\n" +
        "• Tip: Use `/purge` for full filtering & private confirmation!"
    );
  }
  if (parsed.action === "invalid_num") {
    return message.reply("❌ Please give a number between **1 and 100** (or use `/purge`).");
  }
  if (parsed.action === "unknown") {
    return message.reply("Type `!purge help` for available options, or try `/purge`.");
  }

  const resolved = resolvePurgeTarget({
    preset: parsed.preset,
    botId: client.user.id,
  });

  if (
    resolved.requiresMod &&
    !message.member?.permissions?.has(PermissionFlagsBits.ManageMessages)
  ) {
    return message.reply("❌ You need the **Manage Messages** permission to purge other bots' messages.");
  }

  const { deleted } = await purgeChannelMessages(message.channel, {
    limit: parsed.count,
    predicate: resolved.predicate,
    excludeMessageId: message.id,
  });

  const confirm = await message.channel.send(
    deleted > 0
      ? `🧹 Deleted **${deleted}** ${resolved.label}.`
      : `🧹 No unpinned matching ${resolved.label} found in the last 100 messages.`
  );

  // Clean up our own confirmation message after 5 seconds
  setTimeout(() => confirm.delete().catch(() => null), 5000).unref?.();
}

function findMatchingCopypasta(content, guildData, rng = Math.random) {
  const lower = content.toLowerCase();
  const pools = [];

  if (/\btsm\b/i.test(content) || lower.includes("tsm")) {
    const customTsm = (guildData.customCopypastas || [])
      .filter((c) => c.keyword === "tsm")
      .map((c) => c.text);
    pools.push(...TSM_COPYPASTAS, ...customTsm);
  }

  for (const cp of guildData.customCopypastas || []) {
    if (cp.keyword && cp.keyword !== "tsm" && lower.includes(cp.keyword.toLowerCase())) {
      pools.push(cp.text);
    }
  }

  if (pools.length === 0) return null;
  return pools[Math.floor(rng() * pools.length)];
}

module.exports = {
  name: Events.MessageCreate,
  once: false,
  parseLegacyPurgeArgs,
  findMatchingCopypasta,

  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    const content = message.content || "";
    if (!content.trim()) return;

    const guildData = client.store.getGuild(message.guild.id);
    const toggles = guildData.settings.toggles;

    // 1. Legacy !purge command (V1 compatibility)
    if (toggles.prefixPurge && content.toLowerCase().startsWith("!purge")) {
      try {
        await handleLegacyPurge(message, client);
      } catch (err) {
        console.error("[LegacyPurge] Error:", err);
      }
      return;
    }

    // 2. Direct @bot mention reply
    if (
      toggles.mentionReplies &&
      message.mentions.has(client.user, { ignoreEveryone: true, ignoreRepliedUser: true })
    ) {
      const cd = client.cooldowns.consume(
        `mention:${message.channel.id}`,
        5000
      );
      if (cd.allowed) {
        const line =
          MENTION_RESPONSES[Math.floor(Math.random() * MENTION_RESPONSES.length)];
        await message.reply({ content: line, allowedMentions: { repliedUser: false } }).catch(() => null);
      }
      return;
    }

    // 3. TSM & Custom Copypastas (V1 port with per-channel anti-spam cooldown)
    if (toggles.tsmCopypasta) {
      const pasta = findMatchingCopypasta(content, guildData);
      if (pasta) {
        const cooldownMs = (guildData.settings.copypastaCooldownSec ?? 15) * 1000;
        const cd = client.cooldowns.consume(`copypasta:${message.channel.id}`, cooldownMs);
        if (cd.allowed) {
          await message.channel.send(pasta).catch(() => null);
          return;
        }
      }
    }

    // 4. Built-in V1 & Custom Server Chat Triggers
    if (toggles.chatTriggers) {
      const hit = evaluateTriggers(content, guildData);
      if (hit) {
        const cooldownMs = (guildData.settings.triggerCooldownSec ?? 8) * 1000;
        const cd = client.cooldowns.consume(`trigger:${message.channel.id}`, cooldownMs);
        if (cd.allowed) {
          await message.channel.send(hit.response).catch(() => null);
        }
      }
    }
  },
};
