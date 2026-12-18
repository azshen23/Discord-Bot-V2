const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  InteractionContextType,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const { BrandColors, createEmbed } = require("../../utils/embeds");

function renderLobbyMessage(lobby) {
  const isFull = lobby.players.length >= lobby.slots;
  const openSlots = Math.max(0, lobby.slots - lobby.players.length);

  const playerList =
    lobby.players.length > 0
      ? lobby.players.map((id, i) => `${i + 1}. <@${id}>`).join("\n")
      : "_No one yet — click Join!_";

  const subList =
    lobby.subs.length > 0
      ? lobby.subs.map((id) => `• <@${id}>`).join("\n")
      : "_None_";

  const statusText = lobby.closed
    ? "🔒 **Lobby Closed**"
    : isFull
    ? "🟢 **SQUAD FULL — READY TO QUEUE!**"
    : `🟡 **Need ${openSlots} more** (${lobby.players.length}/${lobby.slots})`;

  const embed = createEmbed({
    color: lobby.closed
      ? BrandColors.ERROR
      : isFull
      ? BrandColors.SUCCESS
      : BrandColors.PRIMARY,
    title: `🎮 LFG — ${lobby.game}`,
    description: `${statusText}${lobby.note ? `\n> ${lobby.note}` : ""}`,
    fields: [
      { name: `Roster (${lobby.players.length}/${lobby.slots})`, value: playerList, inline: true },
      { name: `Fill / Subs (${lobby.subs.length})`, value: subList, inline: true },
    ],
    footer: `Hosted by ${lobby.hostTag} • ID: ${lobby.id}`,
  });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`lfg:join:${lobby.id}`)
      .setLabel("Join")
      .setEmoji("✅")
      .setStyle(ButtonStyle.Success)
      .setDisabled(lobby.closed),
    new ButtonBuilder()
      .setCustomId(`lfg:sub:${lobby.id}`)
      .setLabel("Fill / Sub")
      .setEmoji("🪑")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(lobby.closed),
    new ButtonBuilder()
      .setCustomId(`lfg:leave:${lobby.id}`)
      .setLabel("Leave")
      .setEmoji("🚪")
      .setStyle(ButtonStyle.Danger)
      .setDisabled(lobby.closed),
    new ButtonBuilder()
      .setCustomId(`lfg:ping:${lobby.id}`)
      .setLabel("Ping Squad")
      .setEmoji("🔔")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(lobby.closed || lobby.players.length === 0),
    new ButtonBuilder()
      .setCustomId(`lfg:close:${lobby.id}`)
      .setLabel("Close")
      .setEmoji("🔒")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(lobby.closed)
  );

  return { embeds: [embed], components: [row] };
}

module.exports = {
  category: "Fun & Gaming",
  cooldown: 5,
  data: new SlashCommandBuilder()
    .setName("lfg")
    .setDescription("Start an interactive squad / ready-up lobby (for League, Valorant, etc.)")
    .setContexts(InteractionContextType.Guild)
    .addStringOption((opt) =>
      opt
        .setName("game")
        .setDescription("What are we playing? (e.g. League 5-stack, ARAM, Valorant)")
        .setMaxLength(80)
        .setRequired(true)
    )
    .addIntegerOption((opt) =>
      opt
        .setName("slots")
        .setDescription("Total players needed (2-20, default 5)")
        .setMinValue(2)
        .setMaxValue(20)
        .setRequired(false)
    )
    .addStringOption((opt) =>
      opt
        .setName("note")
        .setDescription("Optional note (e.g. 'starting in 10 mins', 'flex queue')")
        .setMaxLength(200)
        .setRequired(false)
    ),

  async execute(interaction, client) {
    const game = interaction.options.getString("game", true);
    const slots = interaction.options.getInteger("slots") ?? 5;
    const note = interaction.options.getString("note") || "";
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

    const lobby = {
      id,
      game,
      slots,
      note,
      hostId: interaction.user.id,
      hostTag: interaction.user.username,
      players: [interaction.user.id],
      subs: [],
      closed: false,
      notifiedFull: false,
      createdAt: Date.now(),
    };

    client.store.updateGuild(interaction.guildId, (data) => {
      data.lobbies[id] = lobby;
      // Keep last 40 lobbies
      const keys = Object.keys(data.lobbies);
      if (keys.length > 40) {
        for (const oldKey of keys.slice(0, keys.length - 40)) {
          delete data.lobbies[oldKey];
        }
      }
    });

    await interaction.reply(renderLobbyMessage(lobby));
  },

  async handleButton(interaction, [, action, lobbyId], client) {
    const guildData = client.store.getGuild(interaction.guildId);
    const lobby = guildData.lobbies?.[lobbyId];

    if (!lobby) {
      return interaction.reply({
        content: "This lobby no longer exists.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const userId = interaction.user.id;

    if (action === "ping") {
      if (
        userId !== lobby.hostId &&
        !interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)
      ) {
        return interaction.reply({
          content: "Only the lobby host (or a mod) can ping the squad!",
          flags: MessageFlags.Ephemeral,
        });
      }
      const mentions = lobby.players.map((id) => `<@${id}>`).join(" ");
      return interaction.reply({
        content: `🔔 **${lobby.game}** — Hop in! ${mentions}`,
      });
    }

    if (action === "close") {
      if (
        userId !== lobby.hostId &&
        !interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)
      ) {
        return interaction.reply({
          content: "Only the lobby host (or a mod) can close this lobby.",
          flags: MessageFlags.Ephemeral,
        });
      }
      lobby.closed = true;
      client.store.saveGuild(interaction.guildId, guildData);
      return interaction.update(renderLobbyMessage(lobby));
    }

    let justFilled = false;

    if (action === "join") {
      if (lobby.players.includes(userId)) {
        return interaction.reply({
          content: "You're already in the roster!",
          flags: MessageFlags.Ephemeral,
        });
      }
      if (lobby.players.length >= lobby.slots) {
        return interaction.reply({
          content: "Roster is already full! Click **Fill / Sub** to hop on the bench.",
          flags: MessageFlags.Ephemeral,
        });
      }
      lobby.subs = lobby.subs.filter((id) => id !== userId);
      lobby.players.push(userId);
      if (lobby.players.length >= lobby.slots && !lobby.notifiedFull) {
        lobby.notifiedFull = true;
        justFilled = true;
      }
    } else if (action === "sub") {
      if (lobby.subs.includes(userId)) {
        return interaction.reply({
          content: "You're already listed as Fill / Sub!",
          flags: MessageFlags.Ephemeral,
        });
      }
      lobby.players = lobby.players.filter((id) => id !== userId);
      lobby.subs.push(userId);
    } else if (action === "leave") {
      const wasIn = lobby.players.includes(userId) || lobby.subs.includes(userId);
      if (!wasIn) {
        return interaction.reply({
          content: "You're not in this lobby.",
          flags: MessageFlags.Ephemeral,
        });
      }
      lobby.players = lobby.players.filter((id) => id !== userId);
      lobby.subs = lobby.subs.filter((id) => id !== userId);
      if (lobby.players.length < lobby.slots) {
        lobby.notifiedFull = false;
      }
    }

    client.store.saveGuild(interaction.guildId, guildData);
    await interaction.update(renderLobbyMessage(lobby));

    if (justFilled) {
      const mentions = lobby.players.map((id) => `<@${id}>`).join(" ");
      await interaction.followUp({
        content: `🎉 **${lobby.game}** is FULL (${lobby.slots}/${lobby.slots})! Let's roll: ${mentions}`,
      });
    }
  },
};
