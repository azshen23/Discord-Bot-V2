const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  MessageFlags,
} = require("discord.js");
const { resolvePurgeTarget, purgeChannelMessages } = require("../../utils/purge");
const { successEmbed, errorEmbed } = require("../../utils/embeds");

module.exports = {
  category: "Moderation",
  cooldown: 5,
  data: new SlashCommandBuilder()
    .setName("purge")
    .setDescription("Delete recent messages in this channel (upgraded from V1 !purge)")
    .setContexts(InteractionContextType.Guild)
    .addIntegerOption((opt) =>
      opt
        .setName("count")
        .setDescription("Maximum number of matching messages to delete (1-100, default 20)")
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(false)
    )
    .addStringOption((opt) =>
      opt
        .setName("target")
        .setDescription("Whose messages to delete (default: this bot)")
        .setRequired(false)
        .addChoices(
          { name: "This Bot (self)", value: "self" },
          { name: "Soul Bot (V1 preset)", value: "soul" },
          { name: "FredBoat (V1 preset)", value: "fredboat" },
          { name: "All Bots", value: "bots" },
          { name: "All Messages", value: "all" }
        )
    )
    .addUserOption((opt) =>
      opt
        .setName("user")
        .setDescription("Or pick any specific user/bot to purge")
        .setRequired(false)
    ),

  async execute(interaction, client) {
    const count = interaction.options.getInteger("count") ?? 20;
    const preset = interaction.options.getString("target") ?? "self";
    const user = interaction.options.getUser("user");

    const resolved = resolvePurgeTarget({
      preset,
      user,
      botId: client.user.id,
    });

    if (
      resolved.requiresMod &&
      !interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)
    ) {
      return interaction.reply({
        embeds: [
          errorEmbed(
            "Permission Required",
            "You need the **Manage Messages** permission to purge messages from other users or bots."
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    const botPerms = interaction.channel.permissionsFor(client.user);
    if (
      resolved.requiresMod &&
      !botPerms?.has(PermissionFlagsBits.ManageMessages)
    ) {
      return interaction.reply({
        embeds: [
          errorEmbed(
            "Missing Bot Permission",
            "I need the **Manage Messages** permission in this channel to delete other users' messages."
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const { deleted, skippedOld, failed } = await purgeChannelMessages(
      interaction.channel,
      {
        limit: count,
        predicate: resolved.predicate,
      }
    );

    const notes = [];
    if (skippedOld > 0) {
      notes.push(`${skippedOld} message(s) older than 14 days were skipped to avoid rate limits.`);
    }
    if (failed > 0) {
      notes.push(`${failed} message(s) couldn't be deleted.`);
    }

    const detail =
      deleted === 0
        ? `No unpinned matching messages found for **${resolved.label}** in the last 100 messages.`
        : `Deleted **${deleted}** message(s) matching **${resolved.label}** (pinned messages are always protected).`;

    await interaction.editReply({
      embeds: [
        successEmbed(
          "Purge Complete",
          notes.length > 0 ? `${detail}\n\n${notes.join("\n")}` : detail
        ),
      ],
    });
  },
};
