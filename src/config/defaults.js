// Default configuration, V1 ports (from azshen23/Discord-Bot), and built-in data packs.

const BOT_PRESETS = {
  soul: {
    id: "866956216420007946",
    label: "Soul",
  },
  fredboat: {
    id: "184405311681986560",
    label: "FredBoat",
  },
};

const TSM_COPYPASTAS = [
  'TSM, also known as "Tossed Six Million", is a North American investment firm often known for their innovative investment strategy of burning up money and failing to return any meaningful results.',
  'TSM, also known as "Throw Some More", is a North American esports organization internationally recognized for their ability to lose any game from a winning position.',
  'TSM, aka "Tribe of Silver Monkeys", is a team in Riot Games\' Minor League that is often ridiculed for being washed-up. It is specifically known for its obnoxious fanbase and mind-numbing throws.',
  'TSM AKA "Throws Six Matches" is a North American team known for their questionable play and inability to win a game. They are currently found in Gate 06 of the Shanghai Pudong Airport making up excuses for not winning a single game at Worlds.',
  'TSM aka "Terminal Six, Mates" are the #1 NA team to speedrun airport any%. Their unique team name reflects the terminal their early flight departs from at Beijing International Airport after humiliating losses in Worlds, which helped them secure the world record pace for the 2020 airport run.',
  'TSM, aka "Two Successful Matches", is a North American League of Legends team. They are most known for winning only 2 games during Season 2022.',
  'TSM, aka "Team Super Mald", is a team in Riot Games\' Minor League that is often ridiculed for being washed-up. It is specifically known for its obnoxious fanbase and mind-numbing throws such as the Clutch Gaming reverse sweep.',
  'TSM, aka "Total Shitshow Manifested", is a team that plays for Riot Games\' Minor League that is often ridiculed for its inability to make it to international competitions.',
  'TSM, aka "Tilting Since MSI", is an NA team that fails to meet expectations ever since MSI 2015, not getting enough sacrifices to complete a ritual that would grant them international success, not even with 20+ Dyrus deaths.',
  'TSM, aka "Tormenting Spica\'s Mind", is a North American League of Legends team. They are most known for hiring exciting up-and-coming jungle prospects and then torturing them with incompetent teammates who throw leads that the jungler created for them.',
  'TSM, aka "Tactical Severely Missteps", is a North American League of Legends team whose ADC always picks the worst position in a team fight.',
  'TSM, aka "Took Swordart\'s Mercedes", is a professional scamming and money laundering agency that covers its operations using poorly managed esports teams.',
  'TSM, aka "Talent Suppression Machine", is a North American esports organization that relies on EU players, neglects to solve their issues, and blames Lenovo.',
  'TSM, aka "Top Support Meta", is a semiconductor manufacturing organization known for picking enchanter support champions for their top laner to complement their hypercarry ADC.',
  'TSM, aka "Their Selling Manager", is a team known for selling their house, car, clothes, and everything to sign the best talent so as to not become CLG.',
];

// Built-in chat triggers ported & modernized from azshen23/Discord-Bot.
// Servers can toggle these off or add their own custom triggers with `/trigger`.
const BUILTIN_TRIGGERS = [
  {
    id: "builtin-need-1",
    pattern: "need 1",
    matchMode: "contains",
    chance: 1.0,
    responses: ["Yeah, need 1 of deez nuts 🥜"],
    builtin: true,
    enabled: true,
  },
  {
    id: "builtin-pog",
    pattern: "pog",
    matchMode: "word",
    chance: null, // null = uses guild's chatTriggerChance (default 10%)
    responses: ["https://giphy.com/gifs/meme-gaming-twitch-c5skRQb3BXp8RwKGKW"],
    builtin: true,
    enabled: true,
  },
  {
    id: "builtin-this",
    pattern: "this",
    matchMode: "word",
    chance: null,
    responses: ["https://cdn.7tv.app/emote/618330c5f1ae15abc7ebb8c6/4x.gif"],
    builtin: true,
    enabled: true,
  },
  {
    id: "builtin-ping",
    pattern: "ping",
    matchMode: "nospace",
    chance: null,
    responses: [
      "Don't ping me 🦆\nhttps://giphy.com/gifs/9skiesphotography-goose-neck-jerk-bseJE0DMIdJAkqeAQ2",
    ],
    builtin: true,
    enabled: true,
  },
];

const MENTION_RESPONSES = [
  "What's up? Run `/help` to see what I can do!",
  "You rang? Try `/lfg` if you need a squad or `/teams` for in-houses.",
  "I'm awake! Need `/purge`, `/poll`, or a `/quote`?",
];

const DEFAULT_GUILD_SETTINGS = {
  toggles: {
    tsmCopypasta: true,
    chatTriggers: true,
    mentionReplies: true,
    prefixPurge: true,
  },
  chatTriggerChance: 0.1, // 10% chance for random meme triggers (same as V1)
  copypastaCooldownSec: 15,
  triggerCooldownSec: 8,
  disabledBuiltinTriggers: [],
};

function createDefaultGuildData(guildId) {
  return {
    guildId,
    settings: structuredClone(DEFAULT_GUILD_SETTINGS),
    customTriggers: [],
    customCopypastas: [],
    quotes: [],
    polls: {},
    lobbies: {},
  };
}

module.exports = {
  BOT_PRESETS,
  TSM_COPYPASTAS,
  BUILTIN_TRIGGERS,
  MENTION_RESPONSES,
  DEFAULT_GUILD_SETTINGS,
  createDefaultGuildData,
};
