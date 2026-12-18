const { SlashCommandBuilder } = require("discord.js");
const { BrandColors, createEmbed } = require("../../utils/embeds");
const { formatUptime } = require("../../utils/duration");

module.exports = {
  category: "Core",
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check the bot's latency and uptime"),

  async execute(interaction, client) {
    const sent = await interaction.reply({
      content: "Pinging... 🏓",
      fetchReply: true,
    });
    const roundtrip = sent.createdTimestamp - interaction.createdTimestamp;
    const wsPing = Math.round(client.ws.ping);

    const embed = createEmbed({
      color: BrandColors.SUCCESS,
      title: "🏓 Pong!",
      fields: [
        { name: "Roundtrip", value: `\`${roundtrip}ms\``, inline: true },
        { name: "WebSocket", value: `\`${wsPing}ms\``, inline: true },
        { name: "Uptime", value: `\`${formatUptime(client.uptime || 0)}\``, inline: true },
      ],
    });

    await interaction.editReply({ content: null, embeds: [embed] });
  },
};
