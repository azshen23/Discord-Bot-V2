const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { BrandColors, createEmbed, errorEmbed } = require("../../utils/embeds");

module.exports = {
  category: "Fun & Gaming",
  cooldown: 2,
  data: new SlashCommandBuilder()
    .setName("choose")
    .setDescription("Let the bot pick randomly from a list of options")
    .addStringOption((opt) =>
      opt
        .setName("options")
        .setDescription("Choices separated by commas or | (e.g. League, Valorant, ARAM)")
        .setRequired(true)
    ),

  async execute(interaction) {
    const raw = interaction.options.getString("options", true);
    const sep = raw.includes("|") ? "|" : ",";
    const choices = raw
      .split(sep)
      .map((s) => s.trim())
      .filter(Boolean);

    if (choices.length < 2) {
      return interaction.reply({
        embeds: [
          errorEmbed(
            "Need More Options",
            "Give me at least 2 options separated by commas (`,`) or pipes (`|`)."
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    const winner = choices[Math.floor(Math.random() * choices.length)];
    const embed = createEmbed({
      color: BrandColors.FUN,
      title: "🎯 Decision Made",
      description: `I pick: **${winner}**`,
      footer: `Chosen from ${choices.length} options`,
    });

    await interaction.reply({ embeds: [embed] });
  },
};
