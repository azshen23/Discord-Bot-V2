// Example discord.js v14 slash command template.
// Drop a copy into `src/commands/<category>/<name>.js` and it will auto-load on startup!

const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  category: "Fun & Gaming",
  cooldown: 3, // seconds per user
  data: new SlashCommandBuilder()
    .setName("example")
    .setDescription("Describe what your command does"),

  async execute(interaction, client) {
    await interaction.reply({ content: "Hey! You used my command!" });
  },
};
