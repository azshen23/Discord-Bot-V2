const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  InteractionContextType,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const { BrandColors, createEmbed, errorEmbed } = require("../../utils/embeds");

const NUMBER_EMOJIS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

function makeBar(pct, width = 12) {
  const filled = Math.round((pct / 100) * width);
  return "█".repeat(filled) + "░".repeat(Math.max(0, width - filled));
}

function renderPollMessage(poll) {
  const voterIds = new Set();
  const counts = poll.options.map(() => 0);

  for (const [userId, picks] of Object.entries(poll.votes || {})) {
    if (picks.length > 0) voterIds.add(userId);
    for (const idx of picks) {
      if (idx >= 0 && idx < counts.length) counts[idx] += 1;
    }
  }

  const totalVotes = counts.reduce((a, b) => a + b, 0);

  const lines = poll.options.map((label, idx) => {
    const count = counts[idx];
    const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
    return `${NUMBER_EMOJIS[idx]} **${label}**\n\`${makeBar(pct)}\` **${pct}%** (${count} ${count === 1 ? "vote" : "votes"})`;
  });

  const embed = createEmbed({
    color: poll.closed ? BrandColors.ERROR : BrandColors.PRIMARY,
    title: `📊 ${poll.question}`,
    description: lines.join("\n\n"),
    footer:
      `${poll.closed ? "🔒 Poll Closed • " : ""}` +
      `${voterIds.size} voter(s) • ${poll.allowMulti ? "Multi-select" : "Single choice"} • Created by ${poll.creatorTag}`,
  });

  const rows = [];
  let currentRow = new ActionRowBuilder();

  poll.options.forEach((label, idx) => {
    if (currentRow.components.length === 5) {
      rows.push(currentRow);
      currentRow = new ActionRowBuilder();
    }
    const shortLabel = label.length > 32 ? `${label.slice(0, 29)}...` : label;
    currentRow.addComponents(
      new ButtonBuilder()
        .setCustomId(`poll:vote:${poll.id}:${idx}`)
        .setEmoji(NUMBER_EMOJIS[idx])
        .setLabel(shortLabel)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(poll.closed)
    );
  });

  if (currentRow.components.length > 0) rows.push(currentRow);

  if (!poll.closed) {
    const controlRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`poll:close:${poll.id}`)
        .setLabel("Close Poll")
        .setEmoji("🔒")
        .setStyle(ButtonStyle.Danger)
    );
    rows.push(controlRow);
  }

  return { embeds: [embed], components: rows };
}

module.exports = {
  category: "Fun & Gaming",
  cooldown: 5,
  data: new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Create an interactive live button poll")
    .setContexts(InteractionContextType.Guild)
    .addStringOption((opt) =>
      opt
        .setName("question")
        .setDescription("The poll question")
        .setMaxLength(200)
        .setRequired(true)
    )
    .addStringOption((opt) =>
      opt
        .setName("options")
        .setDescription("Choices separated by commas or | (2 to 10 options)")
        .setRequired(true)
    )
    .addBooleanOption((opt) =>
      opt
        .setName("allow_multi")
        .setDescription("Allow people to vote for multiple options (default: false)")
        .setRequired(false)
    ),

  async execute(interaction, client) {
    const question = interaction.options.getString("question", true).trim();
    const rawOptions = interaction.options.getString("options", true);
    const allowMulti = interaction.options.getBoolean("allow_multi") ?? false;

    const sep = rawOptions.includes("|") ? "|" : ",";
    const options = rawOptions
      .split(sep)
      .map((s) => s.trim())
      .filter(Boolean);

    if (options.length < 2 || options.length > 10) {
      return interaction.reply({
        embeds: [
          errorEmbed(
            "Invalid Options",
            "Please provide between **2 and 10** choices separated by commas (`,`) or pipes (`|`)."
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const poll = {
      id,
      question,
      options,
      allowMulti,
      creatorId: interaction.user.id,
      creatorTag: interaction.user.username,
      votes: {},
      closed: false,
      createdAt: Date.now(),
    };

    client.store.updateGuild(interaction.guildId, (data) => {
      data.polls[id] = poll;
      const keys = Object.keys(data.polls);
      if (keys.length > 60) {
        for (const oldKey of keys.slice(0, keys.length - 60)) {
          delete data.polls[oldKey];
        }
      }
    });

    await interaction.reply(renderPollMessage(poll));
  },

  async handleButton(interaction, [, action, pollId, optionIdxStr], client) {
    const guildData = client.store.getGuild(interaction.guildId);
    const poll = guildData.polls?.[pollId];

    if (!poll) {
      return interaction.reply({
        content: "This poll was not found or has expired.",
        flags: MessageFlags.Ephemeral,
      });
    }

    if (action === "close") {
      if (
        interaction.user.id !== poll.creatorId &&
        !interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)
      ) {
        return interaction.reply({
          content: "Only the poll creator or a moderator can close this poll.",
          flags: MessageFlags.Ephemeral,
        });
      }
      poll.closed = true;
      client.store.saveGuild(interaction.guildId, guildData);
      return interaction.update(renderPollMessage(poll));
    }

    if (poll.closed) {
      return interaction.reply({
        content: "This poll is already closed!",
        flags: MessageFlags.Ephemeral,
      });
    }

    const idx = Number.parseInt(optionIdxStr, 10);
    if (Number.isNaN(idx) || idx < 0 || idx >= poll.options.length) {
      return interaction.reply({ content: "Invalid option.", flags: MessageFlags.Ephemeral });
    }

    const userId = interaction.user.id;
    const current = Array.isArray(poll.votes[userId]) ? poll.votes[userId] : [];

    if (poll.allowMulti) {
      if (current.includes(idx)) {
        poll.votes[userId] = current.filter((i) => i !== idx);
      } else {
        poll.votes[userId] = [...current, idx];
      }
    } else {
      poll.votes[userId] = current[0] === idx ? [] : [idx];
    }

    if (poll.votes[userId].length === 0) {
      delete poll.votes[userId];
    }

    client.store.saveGuild(interaction.guildId, guildData);
    await interaction.update(renderPollMessage(poll));
  },
};
