const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const {
  DEFAULT_GUILD_SETTINGS,
  createDefaultGuildData,
} = require("../config/defaults");

function deepMergeSettings(existing = {}) {
  return {
    ...DEFAULT_GUILD_SETTINGS,
    ...existing,
    toggles: {
      ...DEFAULT_GUILD_SETTINGS.toggles,
      ...(existing.toggles || {}),
    },
    disabledBuiltinTriggers: Array.isArray(existing.disabledBuiltinTriggers)
      ? existing.disabledBuiltinTriggers
      : [],
  };
}

class GuildStore {
  constructor(dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data")) {
    this.dataDir = path.resolve(dataDir);
    this.guildsDir = path.join(this.dataDir, "guilds");
    this.remindersFile = path.join(this.dataDir, "reminders.json");
    this.cache = new Map();
    this._ensureDirs();
  }

  _ensureDirs() {
    fs.mkdirSync(this.guildsDir, { recursive: true });
  }

  _guildPath(guildId) {
    const safeId = String(guildId).replace(/[^a-zA-Z0-9_-]/g, "");
    return path.join(this.guildsDir, `${safeId}.json`);
  }

  _atomicWrite(filePath, data) {
    this._ensureDirs();
    const tmpPath = `${filePath}.${crypto.randomBytes(4).toString("hex")}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmpPath, filePath);
  }

  getGuild(guildId) {
    if (!guildId) return createDefaultGuildData("global");
    if (this.cache.has(guildId)) {
      return this.cache.get(guildId);
    }

    const filePath = this._guildPath(guildId);
    let data = createDefaultGuildData(guildId);

    if (fs.existsSync(filePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
        data = {
          ...data,
          ...parsed,
          guildId,
          settings: deepMergeSettings(parsed.settings),
          customTriggers: Array.isArray(parsed.customTriggers) ? parsed.customTriggers : [],
          customCopypastas: Array.isArray(parsed.customCopypastas) ? parsed.customCopypastas : [],
          quotes: Array.isArray(parsed.quotes) ? parsed.quotes : [],
          polls: parsed.polls && typeof parsed.polls === "object" ? parsed.polls : {},
          lobbies: parsed.lobbies && typeof parsed.lobbies === "object" ? parsed.lobbies : {},
        };
      } catch (err) {
        console.error(`[Store] Failed to read ${filePath}, using defaults:`, err.message);
      }
    }

    this.cache.set(guildId, data);
    return data;
  }

  saveGuild(guildId, data) {
    this.cache.set(guildId, data);
    this._atomicWrite(this._guildPath(guildId), data);
    return data;
  }

  updateGuild(guildId, updater) {
    const data = this.getGuild(guildId);
    const result = updater(data) || data;
    return this.saveGuild(guildId, result);
  }

  // --- Reminders (global across guilds & DMs) ---

  getReminders() {
    if (!fs.existsSync(this.remindersFile)) {
      return [];
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(this.remindersFile, "utf8"));
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error("[Store] Failed to read reminders.json:", err.message);
      return [];
    }
  }

  saveReminders(reminders) {
    this._atomicWrite(this.remindersFile, reminders);
    return reminders;
  }

  addReminder(reminder) {
    const reminders = this.getReminders();
    const item = {
      id: crypto.randomBytes(4).toString("hex"),
      createdAt: Date.now(),
      ...reminder,
    };
    reminders.push(item);
    this.saveReminders(reminders);
    return item;
  }

  removeReminder(id) {
    const reminders = this.getReminders();
    const next = reminders.filter((r) => r.id !== id);
    const removed = next.length !== reminders.length;
    if (removed) {
      this.saveReminders(next);
    }
    return removed;
  }
}

module.exports = { GuildStore };
