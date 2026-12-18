const { BOT_PRESETS } = require("../config/defaults");

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * Resolves a purge target specification into a filter function and label.
 */
function resolvePurgeTarget({ preset = "self", user = null, botId }) {
  if (user) {
    return {
      requiresMod: user.id !== botId,
      label: user.tag || user.username || `<@${user.id}>`,
      predicate: (msg) => msg.author?.id === user.id,
    };
  }

  switch (preset) {
    case "self":
      return {
        requiresMod: false,
        label: "bot messages",
        predicate: (msg) => msg.author?.id === botId,
      };
    case "soul":
      return {
        requiresMod: true,
        label: `${BOT_PRESETS.soul.label} messages`,
        predicate: (msg) => msg.author?.id === BOT_PRESETS.soul.id,
      };
    case "fredboat":
      return {
        requiresMod: true,
        label: `${BOT_PRESETS.fredboat.label} messages`,
        predicate: (msg) => msg.author?.id === BOT_PRESETS.fredboat.id,
      };
    case "bots":
      return {
        requiresMod: true,
        label: "all bot messages",
        predicate: (msg) => Boolean(msg.author?.bot),
      };
    case "all":
      return {
        requiresMod: true,
        label: "all messages",
        predicate: () => true,
      };
    default:
      return {
        requiresMod: false,
        label: "bot messages",
        predicate: (msg) => msg.author?.id === botId,
      };
  }
}

/**
 * Fetches up to 100 recent messages, filters by predicate, and deletes up to `limit`.
 * Uses Discord's fast bulkDelete for messages < 14 days old, falling back to single deletes for older ones.
 */
async function purgeChannelMessages(channel, { limit = 25, predicate, excludeMessageId = null }) {
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 25));
  const fetchLimit = Math.min(100, Math.max(safeLimit, 100));

  const fetched = await channel.messages.fetch({ limit: fetchLimit });
  const matching = [];

  for (const msg of fetched.values()) {
    if (excludeMessageId && msg.id === excludeMessageId) continue;
    if (msg.pinned) continue; // Protect pinned messages!
    if (predicate(msg)) {
      matching.push(msg);
      if (matching.length >= safeLimit) break;
    }
  }

  if (matching.length === 0) {
    return { deleted: 0, skippedOld: 0, failed: 0 };
  }

  const cutoff = Date.now() - FOURTEEN_DAYS_MS + 60_000;
  const recent = matching.filter((m) => m.createdTimestamp > cutoff);
  const older = matching.filter((m) => m.createdTimestamp <= cutoff);

  let deleted = 0;
  let failed = 0;

  if (recent.length >= 2 && typeof channel.bulkDelete === "function") {
    try {
      const bulkResult = await channel.bulkDelete(recent, true);
      deleted += bulkResult.size;
    } catch {
      // Fallback to individual deletes if bulkDelete fails
      for (const msg of recent) {
        try {
          await msg.delete();
          deleted += 1;
        } catch {
          failed += 1;
        }
      }
    }
  } else {
    for (const msg of recent) {
      try {
        await msg.delete();
        deleted += 1;
      } catch {
        failed += 1;
      }
    }
  }

  // Delete older (>14d) messages individually (capped at 15 to avoid long rate-limit blocks)
  const olderToDelete = older.slice(0, 15);
  const skippedOld = Math.max(0, older.length - olderToDelete.length);
  for (const msg of olderToDelete) {
    try {
      await msg.delete();
      deleted += 1;
    } catch {
      failed += 1;
    }
  }

  return { deleted, skippedOld, failed };
}

module.exports = {
  resolvePurgeTarget,
  purgeChannelMessages,
};
