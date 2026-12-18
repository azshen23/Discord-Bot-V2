const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { parseDuration } = require("../../utils/duration");
const { BrandColors, createEmbed, successEmbed, errorEmbed } = require("../../utils/embeds");

module.exports = {
  category: "Core",
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("remind")
    .setDescription("Set, view, or cancel reminders (persists across restarts)")
    .addSubcommand((sub) =>
      sub
        .setName("set")
        .setDescription("Schedule a reminder")
        .addStringOption((opt) =>
          opt
            .setName("in")
            .setDescription("When to remind you (e.g. 15m, 2h30m, 1d)")
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("message")
            .setDescription("What should I remind you about?")
            .setMaxLength(500)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub.setName("list").setDescription("List your active reminders")
    )
    .addSubcommand((sub) =>
      sub
        .setName("cancel")
        .setDescription("Cancel one of your reminders by ID")
        .addStringOption((opt) =>
          opt.setName("id").setDescription("Reminder ID from /remind list").setRequired(true)
        )
    ),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();

    if (sub === "set") {
      const durationStr = interaction.options.getString("in", true);
      const message = interaction.options.getString("message", true);

      let ms;
      try {
        ms = parseDuration(durationStr);
      } catch (err) {
        return interaction.reply({
          embeds: [errorEmbed("Invalid Duration", err.message)],
          flags: MessageFlags.Ephemeral,
        });
      }

      const existing = client.store
        .getReminders()
        .filter((r) => r.userId === interaction.user.id);
      if (existing.length >= 15) {
        return interaction.reply({
          embeds: [errorEmbed("Limit Reached", "You already have 15 active reminders. Cancel one first.")],
          flags: MessageFlags.Ephemeral,
        });
      }

      const dueAt = Date.now() + ms;
      const reminder = client.store.addReminder({
        userId: interaction.user.id,
        channelId: interaction.channelId,
        guildId: interaction.guildId,
        message,
        dueAt,
      });

      const ts = Math.floor(dueAt / 1000);
      return interaction.reply({
        embeds: [
          successEmbed(
            "Reminder Scheduled",
            `I'll remind you <t:${ts}:R> (<t:${ts}:f>):\n> ${message}\n\nID: \`${reminder.id}\``
          ),
        ],
      });
    }

    if (sub === "list") {
      const mine = client.store
        .getReminders()
        .filter((r) => r.userId === interaction.user.id)
        .sort((a, b) => a.dueAt - b.dueAt);

      if (mine.length === 0) {
        return interaction.reply({
          content: "You have no active reminders. Set one with `/remind set`!",
          flags: MessageFlags.Ephemeral,
        });
      }

      const lines = mine.map(
        (r) => `• \`${r.id}\` — <t:${Math.floor(r.dueAt / 1000)}:R>: ${r.message}`
      );

      return interaction.reply({
        embeds: [
          createEmbed({
            color: BrandColors.GOLD,
            title: "⏰ Your Active Reminders",
            description: lines.join("\n"),
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === "cancel") {
      const id = interaction.options.getString("id", true).trim();
      const target = client.store
        .getReminders()
        .find((r) => r.id === id && r.userId === interaction.user.id);

      if (!target) {
        return interaction.reply({
          embeds: [errorEmbed("Not Found", `No active reminder found with ID \`${id}\`.`)],
          flags: MessageFlags.Ephemeral,
        });
      }

      client.store.removeReminder(id);
      return interaction.reply({
        embeds: [successEmbed("Reminder Cancelled", `Cancelled reminder \`${id}\`: ${target.message}`)],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
