const { SlashCommandBuilder } = require("discord.js");
const { BrandColors, createEmbed } = require("../../utils/embeds");

module.exports = {
  category: "Fun & Gaming",
  cooldown: 2,
  data: new SlashCommandBuilder()
    .setName("coinflip")
    .setDescription("Flip one or more coins")
    .addIntegerOption((opt) =>
      opt
        .setName("count")
        .setDescription("How many coins to flip (1-10, default 1)")
        .setMinValue(1)
        .setMaxValue(10)
        .setRequired(false)
    ),

  async execute(interaction) {
    const count = interaction.options.getInteger("count") ?? 1;
    const flips = Array.from({ length: count }, () =>
      Math.random() < 0.5 ? "Heads" : "Tails"
    );

    if (count === 1) {
      const side = flips[0];
      const embed = createEmbed({
        color: BrandColors.GOLD,
        title: "🪙 Coin Flip",
        description: `It landed on **${side}**!`,
      });
      return interaction.reply({ embeds: [embed] });
    }

    const heads = flips.filter((f) => f === "Heads").length;
    const tails = count - heads;
    const embed = createEmbed({
      color: BrandColors.GOLD,
      title: `🪙 Flipped ${count} Coins`,
      description: flips.map((f) => (f === "Heads" ? "🟡 Heads" : "⚪ Tails")).join(" • "),
      fields: [
        { name: "Heads", value: `**${heads}**`, inline: true },
        { name: "Tails", value: `**${tails}**`, inline: true },
      ],
    });

    await interaction.reply({ embeds: [embed] });
  },
};
