const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { loadCommands } = require("../src/utils/commandLoader");

test("all slash and context menu commands load cleanly with valid schemas", () => {
  const { commands, payload } = loadCommands(path.join(__dirname, "..", "src", "commands"));

  assert.ok(commands.size >= 16, `Expected at least 16 commands, got ${commands.size}`);
  assert.equal(commands.size, payload.length);

  const expectedCommands = [
    "ping",
    "hello",
    "help",
    "config",
    "remind",
    "purge",
    "teams",
    "lfg",
    "poll",
    "quote",
    "copypasta",
    "trigger",
    "roll",
    "coinflip",
    "8ball",
    "choose",
    "Save Quote",
  ];

  for (const name of expectedCommands) {
    assert.ok(commands.has(name), `Missing expected command: ${name}`);
  }

  for (const json of payload) {
    assert.ok(json.name && json.name.length <= 32, `Invalid command name: ${json.name}`);
    // Chat input commands (type 1 or omitted) must have descriptions
    if (!json.type || json.type === 1) {
      assert.ok(
        json.description && json.description.length <= 100,
        `Invalid description for /${json.name}`
      );
    }
  }
});
