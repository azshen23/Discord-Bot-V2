const UNIT_MS = {
  s: 1000,
  sec: 1000,
  secs: 1000,
  second: 1000,
  seconds: 1000,
  m: 60 * 1000,
  min: 60 * 1000,
  mins: 60 * 1000,
  minute: 60 * 1000,
  minutes: 60 * 1000,
  h: 60 * 60 * 1000,
  hr: 60 * 60 * 1000,
  hrs: 60 * 60 * 1000,
  hour: 60 * 60 * 1000,
  hours: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  day: 24 * 60 * 60 * 1000,
  days: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
  week: 7 * 24 * 60 * 60 * 1000,
  weeks: 7 * 24 * 60 * 60 * 1000,
};

const TOKEN_REGEX = /(\d+)\s*([a-zA-Z]+)/g;
const MAX_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MIN_DURATION_MS = 10 * 1000; // 10 seconds

function parseDuration(input) {
  const str = String(input || "").trim();
  if (!str) {
    throw new Error("Please provide a duration like `10m`, `2h30m`, or `1d`.");
  }

  let totalMs = 0;
  let matchedChars = 0;
  let match;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(str)) !== null) {
    const value = Number.parseInt(match[1], 10);
    const unit = match[2].toLowerCase();
    const mult = UNIT_MS[unit];
    if (!mult) {
      throw new Error(`Unknown time unit "${match[2]}". Use \`s\`, \`m\`, \`h\`, \`d\`, or \`w\`.`);
    }
    totalMs += value * mult;
    matchedChars += match[0].length;
  }

  const strippedLen = str.replace(/\s+/g, "").length;
  if (totalMs === 0 || matchedChars < strippedLen) {
    throw new Error(`Couldn't understand duration "${input}". Try \`15m\`, \`2h30m\`, or \`1d\`.`);
  }

  if (totalMs < MIN_DURATION_MS) {
    throw new Error("Duration must be at least 10 seconds.");
  }
  if (totalMs > MAX_DURATION_MS) {
    throw new Error("Duration cannot exceed 30 days.");
  }

  return totalMs;
}

function formatUptime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(" ");
}

module.exports = {
  parseDuration,
  formatUptime,
};
