// Supports standard RPG dice notation like "2d20+5", "d100", "4d6-1", "1d6".

const DICE_REGEX = /^(\d*)d(\d+)([+-]\d+)?$/i;

function parseDiceExpression(input = "1d20") {
  const cleaned = String(input).trim().replace(/\s+/g, "");
  const match = DICE_REGEX.exec(cleaned);
  if (!match) {
    throw new Error(
      `Invalid dice format "${input}". Try formats like \`1d20\`, \`2d6+3\`, \`4d8-1\`, or \`d100\`.`
    );
  }

  const count = match[1] === "" ? 1 : Number.parseInt(match[1], 10);
  const sides = Number.parseInt(match[2], 10);
  const modifier = match[3] ? Number.parseInt(match[3], 10) : 0;

  if (count < 1 || count > 100) {
    throw new Error("Dice count must be between 1 and 100.");
  }
  if (sides < 2 || sides > 10000) {
    throw new Error("Dice sides must be between 2 and 10,000.");
  }

  return { count, sides, modifier, normalized: `${count}d${sides}${modifier > 0 ? `+${modifier}` : modifier < 0 ? `${modifier}` : ""}` };
}

function rollDice(input = "1d20", rng = Math.random) {
  const parsed = parseDiceExpression(input);
  const rolls = [];
  let sum = 0;

  for (let i = 0; i < parsed.count; i++) {
    const value = Math.floor(rng() * parsed.sides) + 1;
    rolls.push(value);
    sum += value;
  }

  const total = sum + parsed.modifier;
  const isNaturalCrit = parsed.count === 1 && parsed.sides === 20 && rolls[0] === 20;
  const isNaturalFail = parsed.count === 1 && parsed.sides === 20 && rolls[0] === 1;

  return {
    ...parsed,
    rolls,
    sum,
    total,
    isNaturalCrit,
    isNaturalFail,
  };
}

module.exports = {
  parseDiceExpression,
  rollDice,
};
