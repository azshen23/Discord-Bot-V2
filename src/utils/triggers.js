const { BUILTIN_TRIGGERS } = require("../config/defaults");

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesTrigger(content, trigger) {
  if (!content || !trigger?.pattern) return false;
  const lowerContent = content.toLowerCase();
  const lowerPattern = trigger.pattern.toLowerCase();

  switch (trigger.matchMode || "contains") {
    case "exact":
      return lowerContent.trim() === lowerPattern.trim();
    case "word": {
      const re = new RegExp(`(?:^|\\W)${escapeRegex(lowerPattern)}(?:$|\\W)`, "i");
      return re.test(content);
    }
    case "nospace":
      return lowerContent.replace(/\s+/g, "").includes(lowerPattern.replace(/\s+/g, ""));
    case "contains":
    default:
      return lowerContent.includes(lowerPattern);
  }
}

function getEffectiveTriggers(guildData) {
  const disabled = new Set(guildData.settings?.disabledBuiltinTriggers || []);
  const builtins = BUILTIN_TRIGGERS.map((t) => ({
    ...t,
    enabled: !disabled.has(t.id),
  }));
  const custom = (guildData.customTriggers || []).map((t) => ({
    ...t,
    builtin: false,
  }));
  return [...custom, ...builtins];
}

/**
 * Evaluates all enabled triggers against a message and returns the first triggered response, or null.
 */
function evaluateTriggers(content, guildData, rng = Math.random) {
  const defaultChance = guildData.settings?.chatTriggerChance ?? 0.1;
  const triggers = getEffectiveTriggers(guildData);

  for (const trigger of triggers) {
    if (!trigger.enabled) continue;
    if (!matchesTrigger(content, trigger)) continue;

    const probability =
      typeof trigger.chance === "number" ? trigger.chance : defaultChance;

    if (rng() < probability) {
      const pool = Array.isArray(trigger.responses)
        ? trigger.responses
        : [trigger.response].filter(Boolean);
      if (pool.length === 0) continue;
      const picked = pool[Math.floor(rng() * pool.length)];
      return { trigger, response: picked };
    }
  }

  return null;
}

module.exports = {
  matchesTrigger,
  getEffectiveTriggers,
  evaluateTriggers,
};
