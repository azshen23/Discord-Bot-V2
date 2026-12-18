const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { GuildStore } = require("../src/storage/store");
const { evaluateTriggers, matchesTrigger } = require("../src/utils/triggers");
const { resolvePurgeTarget, purgeChannelMessages } = require("../src/utils/purge");
const { parseLegacyPurgeArgs, findMatchingCopypasta } = require("../src/events/messageCreate");

test("GuildStore persists guild settings and reminders atomically", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "discord-bot-v2-test-"));
  try {
    const store1 = new GuildStore(tmpDir);
    store1.updateGuild("guild-123", (data) => {
      data.settings.toggles.tsmCopypasta = false;
      data.quotes.push({ id: 1, text: "gg go next" });
    });

    const reminder = store1.addReminder({
      userId: "u1",
      channelId: "c1",
      message: "queue up",
      dueAt: Date.now() + 60_000,
    });

    // Reload from disk in fresh instance
    const store2 = new GuildStore(tmpDir);
    const loaded = store2.getGuild("guild-123");
    assert.equal(loaded.settings.toggles.tsmCopypasta, false);
    assert.equal(loaded.settings.toggles.chatTriggers, true);
    assert.equal(loaded.quotes.length, 1);
    assert.equal(loaded.quotes[0].text, "gg go next");

    assert.equal(store2.getReminders().length, 1);
    assert.equal(store2.removeReminder(reminder.id), true);
    assert.equal(store2.getReminders().length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("V1 chat triggers and custom triggers evaluate accurately", () => {
  const guildData = {
    settings: { chatTriggerChance: 0.1, disabledBuiltinTriggers: [] },
    customTriggers: [
      {
        id: "tr-1",
        pattern: "ff15",
        response: "never surrender!",
        chance: 1.0,
        matchMode: "word",
        enabled: true,
      },
    ],
  };

  // Built-in "need 1" has 100% chance
  const needOne = evaluateTriggers("anyone need 1 for league?", guildData, () => 0.99);
  assert.ok(needOne && needOne.response.includes("deez nuts"));

  // Built-in "pog" uses guild 10% chance
  assert.equal(evaluateTriggers("that play was pog!", guildData, () => 0.5), null);
  const pogHit = evaluateTriggers("that play was pog!", guildData, () => 0.05);
  assert.ok(pogHit && pogHit.response.includes("giphy.com"));

  // Custom trigger
  const customHit = evaluateTriggers("bro ff15", guildData, () => 0.5);
  assert.equal(customHit.response, "never surrender!");

  // No-space match for "p i n g"
  assert.equal(
    matchesTrigger("stop p i n g ing me", { pattern: "ping", matchMode: "nospace" }),
    true
  );
});

test("V1 TSM copypasta & legacy !purge parsing work cleanly", () => {
  const pasta = findMatchingCopypasta("TSM won worlds?", { customCopypastas: [] }, () => 0.2);
  assert.ok(pasta && pasta.includes("TSM"));

  assert.deepEqual(parseLegacyPurgeArgs("!purge all"), {
    action: "purge",
    preset: "self",
    count: 100,
  });
  assert.deepEqual(parseLegacyPurgeArgs("!purge 15"), {
    action: "purge",
    preset: "self",
    count: 15,
  });
  assert.deepEqual(parseLegacyPurgeArgs("!purge soul"), {
    action: "purge",
    preset: "soul",
    count: 100,
  });
  assert.deepEqual(parseLegacyPurgeArgs("!purge fredboat"), {
    action: "purge",
    preset: "fredboat",
    count: 100,
  });
});

test("purge engine protects pinned messages and uses bulkDelete for recent messages", async () => {
  const now = Date.now();
  const mockMessages = new Map([
    ["1", { id: "1", author: { id: "bot-1", bot: true }, pinned: false, createdTimestamp: now - 1000 }],
    ["2", { id: "2", author: { id: "bot-1", bot: true }, pinned: true, createdTimestamp: now - 2000 }],
    ["3", { id: "3", author: { id: "bot-1", bot: true }, pinned: false, createdTimestamp: now - 3000 }],
    ["4", { id: "4", author: { id: "user-9", bot: false }, pinned: false, createdTimestamp: now - 4000 }],
  ]);

  let bulkDeletedIds = [];
  const mockChannel = {
    messages: { fetch: async () => mockMessages },
    bulkDelete: async (msgs) => {
      bulkDeletedIds = msgs.map((m) => m.id);
      return new Map(msgs.map((m) => [m.id, m]));
    },
  };

  const target = resolvePurgeTarget({ preset: "self", botId: "bot-1" });
  assert.equal(target.requiresMod, false);

  const res = await purgeChannelMessages(mockChannel, {
    limit: 10,
    predicate: target.predicate,
  });

  assert.equal(res.deleted, 2);
  assert.deepEqual(bulkDeletedIds, ["1", "3"]);
});
