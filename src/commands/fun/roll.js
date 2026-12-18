const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { rollDice } = require("../../utils/dice");
const { BrandColors, createEmbed, errorEmbed } = require("../../utils/embeds");

module.exports = {
  category: "Fun & Gaming",
  cooldown: 2,
  data: new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Roll RPG dice (e.g. 1d20, 2d6+3, 4d8-1, d100)")
    .addStringOption((opt) =>
      opt
        .setName("dice")
        .setDescription("Dice expression (default: 1d20)")
        .setRequired(false)
    ),

  async execute(interaction) {
    const expr = interaction.options.getString("dice") || "1d20";
    let result;
    try {
      result = rollDice(expr);
    } catch (err) {
      return interaction.reply({
        embeds: [errorEmbed("Invalid Dice", err.message)],
        flags: MessageFlags.Ephemeral,
      });
    }

    const color = result.isNaturalCrit
      ? BrandColors.SUCCESS
      : result.isNaturalFail
      ? BrandColors.ERROR
      : BrandColors.FUN;

    const badge = result.isNaturalCrit
      ? " — **CRITICAL 20! 🔥**"
      : result.isNaturalFail
      ? " — **NATURAL 1! 💀**"
      : "";

    const breakdown =
      result.rolls.length <= 25
        ? `[${result.rolls.join(", ")}]`
        : `[${result.rolls.slice(0, 25).join(", ")}, ... (${result.rolls.length} dice)]`;

    const modText =
      result.modifier > 0
        ? ` + ${result.modifier}`
        : result.modifier < 0
        ? ` - ${Math.abs(result.modifier)}`
        : "";

    const embed = createEmbed({
      color,
      title: `🎲 Rolled ${result.normalized}`,
      description: `**Total: ${result.total}**${badge}\nRolls: \`${breakdown}${modText}\``,
    });

    await interaction.reply({ embeds: [embed] });
  },
};
