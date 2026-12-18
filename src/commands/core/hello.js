const { SlashCommandBuilder } = require("discord.js");

const GREETINGS = [
  "Choo choo! 🚅",
  "Choo choo! All aboard! 🚅",
  "Hey there! Run `/help` to see all my tricks. 🚅",
];

module.exports = {
  category: "Core",
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("hello")
    .setDescription("Say hello to the bot!"),

  async execute(interaction) {
    const line = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    await interaction.reply({ content: line });
  },
};
