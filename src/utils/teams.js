const LOL_ROLES = ["Top", "Jungle", "Mid", "ADC", "Support"];

function shuffle(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function parsePlayerList(raw) {
  if (!raw) return [];
  const separator = raw.includes(",") ? "," : /\s+/;
  const seen = new Set();
  const players = [];

  for (const part of String(raw).split(separator)) {
    const name = part.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      players.push(name);
    }
  }
  return players;
}

function buildTeams(players, { teamCount = 2, assignRoles = false, rng = Math.random } = {}) {
  if (!Array.isArray(players) || players.length < 2) {
    throw new Error("Need at least 2 players to make teams.");
  }

  const clampedTeams = Math.max(2, Math.min(teamCount, players.length));
  const shuffled = shuffle(players, rng);
  const teams = Array.from({ length: clampedTeams }, () => []);

  shuffled.forEach((player, idx) => {
    teams[idx % clampedTeams].push(player);
  });

  if (!assignRoles) {
    return teams.map((members, index) => ({
      name: clampedTeams === 2 ? (index === 0 ? "Blue Side" : "Red Side") : `Team ${index + 1}`,
      members: members.map((name) => ({ name, role: null })),
    }));
  }

  return teams.map((members, index) => {
    const roles = shuffle(LOL_ROLES, rng);
    return {
      name: clampedTeams === 2 ? (index === 0 ? "Blue Side" : "Red Side") : `Team ${index + 1}`,
      members: members.map((name, i) => ({
        name,
        role: roles[i] || `Flex ${i - LOL_ROLES.length + 1}`,
      })),
    };
  });
}

module.exports = {
  LOL_ROLES,
  shuffle,
  parsePlayerList,
  buildTeams,
};
