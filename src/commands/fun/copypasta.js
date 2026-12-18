const {
  SlashCommandBuilder,
  InteractionContextType,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const { TSM_COPYPASTAS } = require("../../config/defaults");
const { BrandColors, createEmbed, successEmbed, errorEmbed } = require("../../utils/embeds");

module.exports = {
  category: "Fun & Gaming",
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("copypasta")
    .setDescription("Drop a TSM or custom server copypasta, or add your own")
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((sub) =>
      sub
        .setName("random")
        .setDescription("Send a random copypasta")
        .addStringOption((opt) =>
          opt
            .setName("pack")
            .setDescription("Filter by keyword/pack (e.g. tsm)")
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub.setName("list").setDescription("List built-in TSM count and custom server copypastas")
    )
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Add a custom copypasta (also auto-triggers in chat on its keyword!)")
        .addStringOption((opt) =>
          opt
            .setName("keyword")
            .setDescription("Trigger word in chat (e.g. tsm, c9, inting)")
            .setMaxLength(40)
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("text")
            .setDescription("The copypasta text")
            .setMaxLength(1500)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Remove a custom server copypasta by ID")
        .addStringOption((opt) =>
          opt.setName("id").setDescription("Copypasta ID from /copypasta list").setRequired(true)
        )
    ),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const guildData = client.store.getGuild(interaction.guildId);

    if (sub === "random") {
      const pack = interaction.options.getString("pack")?.trim().toLowerCase();
      let pool = [
        ...TSM_COPYPASTAS.map((text) => ({ keyword: "tsm", text })),
        ...guildData.customCopypastas,
      ];

      if (pack) {
        pool = pool.filter((c) => c.keyword.toLowerCase() === pack);
      }

      if (pool.length === 0) {
        return interaction.reply({
          content: `No copypastas found for pack \`${pack}\`. Add one with \`/copypasta add\`!`,
          flags: MessageFlags.Ephemeral,
        });
      }

      const picked = pool[Math.floor(Math.random() * pool.length)];
      return interaction.reply({ content: picked.text });
    }

    if (sub === "list") {
      const customLines =
        guildData.customCopypastas.length > 0
          ? guildData.customCopypastas
              .slice(-15)
              .map(
                (c) =>
                  `• \`${c.id}\` [**${c.keyword}**] — ${
                    c.text.length > 75 ? `${c.text.slice(0, 72)}...` : c.text
                  }`
              )
              .join("\n")
          : "_None yet — add one with `/copypasta add`!_";

      return interaction.reply({
        embeds: [
          createEmbed({
            color: BrandColors.FUN,
            title: "🍝 Server Copypastas",
            fields: [
              {
                name: "Built-in V1 TSM Pack",
                value: `**${TSM_COPYPASTAS.length}** classic TSM copypastas (auto-triggers on \`tsm\`, toggle via \`/config\`).`,
              },
              {
                name: `Custom Server Copypastas (${guildData.customCopypastas.length})`,
                value: customLines,
              },
            ],
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === "add") {
      const keyword = interaction.options.getString("keyword", true).trim().toLowerCase();
      const text = interaction.options.getString("text", true).trim();

      if (guildData.customCopypastas.length >= 100) {
        return interaction.reply({
          embeds: [errorEmbed("Limit Reached", "Maximum 100 custom copypastas per server.")],
          flags: MessageFlags.Ephemeral,
        });
      }

      const id = `cp-${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 4)}`;
      guildData.customCopypastas.push({
        id,
        keyword,
        text,
        addedBy: interaction.user.id,
        createdAt: Date.now(),
      });
      client.store.saveGuild(interaction.guildId, guildData);

      return interaction.reply({
        embeds: [
          successEmbed(
            "Copypasta Added",
            `Saved \`${id}\` under keyword **\`${keyword}\`**. It will also auto-trigger in chat when copypastas are enabled!`
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === "remove") {
      const id = interaction.options.getString("id", true).trim();
      const target = guildData.customCopypastas.find((c) => c.id === id);

      if (!target) {
        return interaction.reply({
          embeds: [errorEmbed("Not Found", `No custom copypasta found with ID \`${id}\`.`)],
          flags: MessageFlags.Ephemeral,
        });
      }

      const canDelete =
        target.addedBy === interaction.user.id ||
        interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages);
      if (!canDelete) {
        return interaction.reply({
          embeds: [errorEmbed("Permission Required", "Only the creator or a mod can remove this copypasta.")],
          flags: MessageFlags.Ephemeral,
        });
      }

      guildData.customCopypastas = guildData.customCopypastas.filter((c) => c.id !== id);
      client.store.saveGuild(interaction.guildId, guildData);

      return interaction.reply({
        embeds: [successEmbed("Copypasta Removed", `Deleted \`${id}\`.`)],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
