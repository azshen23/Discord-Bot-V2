const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  InteractionContextType,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const { BrandColors, createEmbed, successEmbed, errorEmbed } = require("../../utils/embeds");

function renderQuoteEmbed(quote) {
  const authorLine = quote.authorId
    ? `— <@${quote.authorId}>`
    : quote.authorName
    ? `— **${quote.authorName}**`
    : "— Anonymous";

  const extra = quote.messageUrl ? `\n[Jump to original message](${quote.messageUrl})` : "";

  return createEmbed({
    color: BrandColors.GOLD,
    title: `💬 Quote #${quote.id}`,
    description: `> "${quote.text}"\n\n${authorLine}${extra}`,
    footer: `Saved by ${quote.savedByTag} • ${new Date(quote.createdAt).toLocaleDateString()}`,
  });
}

function nextQuoteId(quotes) {
  return quotes.reduce((max, q) => Math.max(max, q.id || 0), 0) + 1;
}

module.exports = {
  category: "Fun & Gaming",
  cooldown: 2,
  renderQuoteEmbed,
  nextQuoteId,
  data: new SlashCommandBuilder()
    .setName("quote")
    .setDescription("Save and pull out-of-context server quotes (also works via right-click → Apps!)")
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Save a memorable quote to this server's quote board")
        .addStringOption((opt) =>
          opt
            .setName("text")
            .setDescription("What did they say?")
            .setMaxLength(500)
            .setRequired(true)
        )
        .addUserOption((opt) =>
          opt.setName("author").setDescription("Who said it?").setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("random")
        .setDescription("Pull a random quote from the server")
        .addUserOption((opt) =>
          opt.setName("author").setDescription("Filter by who said it").setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("List recent saved quotes")
        .addUserOption((opt) =>
          opt.setName("author").setDescription("Filter by who said it").setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("delete")
        .setDescription("Delete a quote by its #ID")
        .addIntegerOption((opt) =>
          opt.setName("id").setDescription("Quote ID number").setMinValue(1).setRequired(true)
        )
    ),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const guildData = client.store.getGuild(interaction.guildId);

    if (sub === "add") {
      const text = interaction.options.getString("text", true).trim();
      const author = interaction.options.getUser("author");

      const quote = {
        id: nextQuoteId(guildData.quotes),
        text,
        authorId: author?.id || null,
        authorName: author?.username || null,
        savedById: interaction.user.id,
        savedByTag: interaction.user.username,
        messageUrl: null,
        createdAt: Date.now(),
      };

      guildData.quotes.push(quote);
      client.store.saveGuild(interaction.guildId, guildData);

      return interaction.reply({ embeds: [renderQuoteEmbed(quote)] });
    }

    if (sub === "random") {
      const author = interaction.options.getUser("author");
      const pool = author
        ? guildData.quotes.filter((q) => q.authorId === author.id)
        : guildData.quotes;

      if (pool.length === 0) {
        return interaction.reply({
          content: author
            ? `No quotes saved for ${author} yet. Right-click one of their messages → **Apps → Save Quote**!`
            : "No quotes saved yet! Use `/quote add` or right-click any message → **Apps → Save Quote**.",
          flags: MessageFlags.Ephemeral,
        });
      }

      const picked = pool[Math.floor(Math.random() * pool.length)];
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`quote:random:${author?.id || "any"}`)
          .setLabel("Another Quote")
          .setEmoji("🎲")
          .setStyle(ButtonStyle.Secondary)
      );

      return interaction.reply({
        embeds: [renderQuoteEmbed(picked)],
        components: pool.length > 1 ? [row] : [],
      });
    }

    if (sub === "list") {
      const author = interaction.options.getUser("author");
      const pool = author
        ? guildData.quotes.filter((q) => q.authorId === author.id)
        : guildData.quotes;

      if (pool.length === 0) {
        return interaction.reply({
          content: "No matching quotes saved yet!",
          flags: MessageFlags.Ephemeral,
        });
      }

      const recent = pool.slice(-15).reverse();
      const lines = recent.map((q) => {
        const preview = q.text.length > 85 ? `${q.text.slice(0, 82)}...` : q.text;
        const who = q.authorId ? `<@${q.authorId}>` : q.authorName || "Anon";
        return `**#${q.id}** "${preview}" — ${who}`;
      });

      return interaction.reply({
        embeds: [
          createEmbed({
            color: BrandColors.GOLD,
            title: `📚 Server Quotes (${pool.length} total)`,
            description: lines.join("\n"),
            footer: pool.length > 15 ? "Showing the 15 most recent quotes" : undefined,
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === "delete") {
      const id = interaction.options.getInteger("id", true);
      const quote = guildData.quotes.find((q) => q.id === id);

      if (!quote) {
        return interaction.reply({
          embeds: [errorEmbed("Not Found", `Quote #${id} doesn't exist.`)],
          flags: MessageFlags.Ephemeral,
        });
      }

      const canDelete =
        quote.savedById === interaction.user.id ||
        quote.authorId === interaction.user.id ||
        interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages);

      if (!canDelete) {
        return interaction.reply({
          embeds: [
            errorEmbed(
              "Permission Required",
              "Only the person who saved the quote, the author, or a mod can delete it."
            ),
          ],
          flags: MessageFlags.Ephemeral,
        });
      }

      guildData.quotes = guildData.quotes.filter((q) => q.id !== id);
      client.store.saveGuild(interaction.guildId, guildData);

      return interaction.reply({
        embeds: [successEmbed("Quote Deleted", `Removed Quote #${id}.`)],
        flags: MessageFlags.Ephemeral,
      });
    }
  },

  async handleButton(interaction, [, action, authorFilter], client) {
    if (action !== "random") return;
    const guildData = client.store.getGuild(interaction.guildId);
    const pool =
      authorFilter && authorFilter !== "any"
        ? guildData.quotes.filter((q) => q.authorId === authorFilter)
        : guildData.quotes;

    if (pool.length === 0) {
      return interaction.reply({ content: "No quotes available!", flags: MessageFlags.Ephemeral });
    }

    const picked = pool[Math.floor(Math.random() * pool.length)];
    await interaction.update({ embeds: [renderQuoteEmbed(picked)] });
  },
};
