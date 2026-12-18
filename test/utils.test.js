const test = require("node:test");
const assert = require("node:assert/strict");
const { parseDiceExpression, rollDice } = require("../src/utils/dice");
const { parsePlayerList, buildTeams, LOL_ROLES } = require("../src/utils/teams");
const { parseDuration, formatUptime } = require("../src/utils/duration");
const { CooldownManager } = require("../src/utils/cooldowns");

test("dice parser & roller handle standard expressions and modifiers", () => {
  assert.deepEqual(parseDiceExpression("2d6+3"), {
    count: 2,
    sides: 6,
    modifier: 3,
    normalized: "2d6+3",
  });

  const maxRoll = rollDice("1d20", () => 0.9999);
  assert.equal(maxRoll.total, 20);
  assert.equal(maxRoll.isNaturalCrit, true);
  assert.equal(maxRoll.isNaturalFail, false);

  const minRoll = rollDice("1d20", () => 0.0);
  assert.equal(minRoll.total, 1);
  assert.equal(minRoll.isNaturalFail, true);

  const modded = rollDice("3d6-2", () => 0.5);
  assert.equal(modded.sum, 12);
  assert.equal(modded.total, 10);

  assert.throws(() => parseDiceExpression("invalid"), /Invalid dice format/);
  assert.throws(() => parseDiceExpression("101d6"), /between 1 and 100/);
});

test("teams builder parses players, splits evenly, and assigns LoL roles", () => {
  assert.deepEqual(parsePlayerList("Alice, Bob, Charlie, alice"), [
    "Alice",
    "Bob",
    "Charlie",
  ]);
  assert.deepEqual(parsePlayerList("p1 p2 p3 p4"), ["p1", "p2", "p3", "p4"]);

  const players = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
  const teams = buildTeams(players, { teamCount: 2, assignRoles: true, rng: () => 0.42 });

  assert.equal(teams.length, 2);
  assert.equal(teams[0].name, "Blue Side");
  assert.equal(teams[1].name, "Red Side");
  assert.equal(teams[0].members.length, 5);
  assert.equal(teams[1].members.length, 5);

  const blueRoles = new Set(teams[0].members.map((m) => m.role));
  assert.deepEqual(blueRoles, new Set(LOL_ROLES));
});

test("duration parser handles composite units and rejects invalid ranges", () => {
  assert.equal(parseDuration("15m"), 15 * 60 * 1000);
  assert.equal(parseDuration("2h30m"), (2 * 60 + 30) * 60 * 1000);
  assert.equal(parseDuration("1d"), 24 * 60 * 60 * 1000);
  assert.equal(formatUptime(90061000), "1d 1h 1m 1s");

  assert.throws(() => parseDuration("5s"), /at least 10 seconds/);
  assert.throws(() => parseDuration("40d"), /cannot exceed 30 days/);
  assert.throws(() => parseDuration("banana"), /Couldn't understand/);
});

test("cooldown manager blocks until window expires", () => {
  const cd = new CooldownManager();
  assert.equal(cd.consume("k", 5000, 1000).allowed, true);
  const blocked = cd.consume("k", 5000, 3000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remainingMs, 3000);
  assert.equal(cd.consume("k", 5000, 6000).allowed, true);
});
