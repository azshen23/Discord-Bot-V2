const {
  ContextMenuCommandBuilder,
  ApplicationCommandType,
  InteractionContextType,
  MessageFlags,
} = require("discord.js");
const { renderQuoteEmbed, nextQuoteId } = require("../fun/quote");
const { errorEmbed } = require("../../utils/embeds");

module.exports = {
  category: "Context Menu",
  cooldown: 3,
  data: new ContextMenuCommandBuilder()
    .setName("Save Quote")
    .setType(ApplicationCommandType.Message)
    .setContexts(InteractionContextType.Guild),

  async execute(interaction, client) {
    const target = interaction.targetMessage;
    const text = (target.cleanContent || target.content || "").trim();

    if (!text) {
      return interaction.reply({
        embeds: [errorEmbed("Nothing to Quote", "That message has no text content to save.")],
        flags: MessageFlags.Ephemeral,
      });
    }

    const guildData = client.store.getGuild(interaction.guildId);
    const trimmed = text.length > 500 ? `${text.slice(0, 497)}...` : text;

    const quote = {
      id: nextQuoteId(guildData.quotes),
      text: trimmed,
      authorId: target.author.id,
      authorName: target.author.username,
      savedById: interaction.user.id,
      savedByTag: interaction.user.username,
      messageUrl: target.url,
      createdAt: Date.now(),
    };

    guildData.quotes.push(quote);
    client.store.saveGuild(interaction.guildId, guildData);

    await interaction.reply({
      content: "📌 Saved to the server quote board!",
      embeds: [renderQuoteEmbed(quote)],
    });
  },
};
