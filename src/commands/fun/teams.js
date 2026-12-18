const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { buildTeams, parsePlayerList } = require("../../utils/teams");
const { BrandColors, createEmbed, errorEmbed } = require("../../utils/embeds");

// In-memory cache for active team boards so Reroll / Toggle Roles buttons work seamlessly
const teamSessions = new Map();

function renderTeamsMessage(sessionId, session) {
  const teams = buildTeams(session.players, {
    teamCount: session.teamCount,
    assignRoles: session.assignRoles,
  });

  const fields = teams.map((team) => ({
    name: `${team.name} (${team.members.length})`,
    value: team.members
      .map((m, idx) =>
        m.role ? `**${m.role}:** ${m.name}` : `${idx + 1}. ${m.name}`
      )
      .join("\n"),
    inline: true,
  }));

  const embed = createEmbed({
    color: BrandColors.FUN,
    title: "⚔️ Custom Game Teams",
    description:
      `Randomized **${session.players.length}** players into **${teams.length}** teams` +
      (session.assignRoles ? " with **League roles**" : "") +
      `.`,
    fields,
    footer: `Roll #${session.rollCount} • Source: ${session.source}`,
  });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`teams:reroll:${sessionId}`)
      .setLabel("Reroll Teams")
      .setEmoji("🎲")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`teams:roles:${sessionId}`)
      .setLabel(session.assignRoles ? "LoL Roles: ON" : "LoL Roles: OFF")
      .setEmoji("🎮")
      .setStyle(session.assignRoles ? ButtonStyle.Success : ButtonStyle.Secondary)
  );

  return { embeds: [embed], components: [row] };
}

module.exports = {
  category: "Fun & Gaming",
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("teams")
    .setDescription("Randomize teams for in-houses/customs (from a list or your voice channel)")
    .addStringOption((opt) =>
      opt
        .setName("players")
        .setDescription("Comma- or space-separated player names (leave blank to use your voice channel)")
        .setRequired(false)
    )
    .addIntegerOption((opt) =>
      opt
        .setName("count")
        .setDescription("Number of teams (2-6, default 2)")
        .setMinValue(2)
        .setMaxValue(6)
        .setRequired(false)
    )
    .addBooleanOption((opt) =>
      opt
        .setName("lol_roles")
        .setDescription("Randomly assign Top / Jungle / Mid / ADC / Support roles")
        .setRequired(false)
    ),

  async execute(interaction) {
    const rawPlayers = interaction.options.getString("players");
    const teamCount = interaction.options.getInteger("count") ?? 2;
    const assignRoles = interaction.options.getBoolean("lol_roles") ?? false;

    let players = [];
    let source = "Custom list";

    if (rawPlayers) {
      players = parsePlayerList(rawPlayers);
    } else {
      const vc = interaction.member?.voice?.channel;
      if (!vc) {
        return interaction.reply({
          embeds: [
            errorEmbed(
              "No Players Provided",
              "Either pass `players: Alice, Bob, ...` or join a **Voice Channel** first and I'll grab everyone in the call!"
            ),
          ],
          flags: MessageFlags.Ephemeral,
        });
      }
      players = vc.members
        .filter((m) => !m.user.bot)
        .map((m) => m.displayName);
      source = `🔊 ${vc.name}`;
    }

    if (players.length < 2) {
      return interaction.reply({
        embeds: [errorEmbed("Not Enough Players", "Need at least **2** players to split into teams.")],
        flags: MessageFlags.Ephemeral,
      });
    }

    const sessionId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const session = {
      players,
      teamCount,
      assignRoles,
      source,
      rollCount: 1,
      createdAt: Date.now(),
    };

    teamSessions.set(sessionId, session);
    if (teamSessions.size > 200) {
      const oldestKey = teamSessions.keys().next().value;
      teamSessions.delete(oldestKey);
    }

    await interaction.reply(renderTeamsMessage(sessionId, session));
  },

  async handleButton(interaction, [, action, sessionId]) {
    const session = teamSessions.get(sessionId);
    if (!session) {
      return interaction.reply({
        content: "This team board has expired (bot restarted). Run `/teams` again!",
        flags: MessageFlags.Ephemeral,
      });
    }

    if (action === "roles") {
      session.assignRoles = !session.assignRoles;
    }
    session.rollCount += 1;

    await interaction.update(renderTeamsMessage(sessionId, session));
  },
};
