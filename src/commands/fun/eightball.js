const { SlashCommandBuilder } = require("discord.js");
const { BrandColors, createEmbed } = require("../../utils/embeds");

const ANSWERS = [
  { text: "100% yes, lock it in.", mood: "yes" },
  { text: "Without a doubt.", mood: "yes" },
  { text: "Most likely — send it.", mood: "yes" },
  { text: "Signs point to yes.", mood: "yes" },
  { text: "Yes, free elo.", mood: "yes" },
  { text: "Ask again after the next game.", mood: "maybe" },
  { text: "Reply hazy, try again.", mood: "maybe" },
  { text: "Better not tell you now.", mood: "maybe" },
  { text: "50/50 coinflip honestly.", mood: "maybe" },
  { text: "Don't count on it.", mood: "no" },
  { text: "My sources say no.", mood: "no" },
  { text: "Very doubtful — ff15.", mood: "no" },
  { text: "Absolutely not.", mood: "no" },
];

module.exports = {
  category: "Fun & Gaming",
  cooldown: 2,
  data: new SlashCommandBuilder()
    .setName("8ball")
    .setDescription("Ask the Magic 8-Ball a yes/no question")
    .addStringOption((opt) =>
      opt
        .setName("question")
        .setDescription("What do you want to ask?")
        .setMaxLength(250)
        .setRequired(true)
    ),

  async execute(interaction) {
    const question = interaction.options.getString("question", true);
    const pick = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
    const color =
      pick.mood === "yes"
        ? BrandColors.SUCCESS
        : pick.mood === "no"
        ? BrandColors.ERROR
        : BrandColors.WARNING;

    const embed = createEmbed({
      color,
      title: "🎱 Magic 8-Ball",
      fields: [
        { name: "Question", value: question },
        { name: "Answer", value: `**${pick.text}**` },
      ],
    });

    await interaction.reply({ embeds: [embed] });
  },
};
