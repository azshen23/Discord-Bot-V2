class CooldownManager {
  constructor() {
    this.expirations = new Map();
  }

  /**
   * Checks whether a key is currently on cooldown.
   * Returns remaining milliseconds (0 if ready).
   */
  remainingMs(key, now = Date.now()) {
    const expiresAt = this.expirations.get(key);
    if (!expiresAt) return 0;
    const diff = expiresAt - now;
    if (diff <= 0) {
      this.expirations.delete(key);
      return 0;
    }
    return diff;
  }

  /**
   * Attempts to consume a cooldown. Returns { allowed, remainingMs }.
   */
  consume(key, durationMs, now = Date.now()) {
    if (!durationMs || durationMs <= 0) {
      return { allowed: true, remainingMs: 0 };
    }
    const rem = this.remainingMs(key, now);
    if (rem > 0) {
      return { allowed: false, remainingMs: rem };
    }
    this.expirations.set(key, now + durationMs);
    if (this.expirations.size > 2000) {
      this.prune(now);
    }
    return { allowed: true, remainingMs: 0 };
  }

  prune(now = Date.now()) {
    for (const [key, expiresAt] of this.expirations.entries()) {
      if (expiresAt <= now) {
        this.expirations.delete(key);
      }
    }
  }
}

module.exports = { CooldownManager };
