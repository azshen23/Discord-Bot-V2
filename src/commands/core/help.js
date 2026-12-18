const { SlashCommandBuilder, ApplicationCommandType, MessageFlags } = require("discord.js");
const { BrandColors, createEmbed } = require("../../utils/embeds");

module.exports = {
  category: "Core",
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Browse all bot commands and features")
    .addStringOption((opt) =>
      opt
        .setName("command")
        .setDescription("Show details for a specific command")
        .setRequired(false)
    ),

  async execute(interaction, client) {
    const query = interaction.options.getString("command")?.toLowerCase().replace(/^\//, "");

    if (query) {
      const cmd = client.commands.get(query);
      if (!cmd) {
        return interaction.reply({
          content: `Couldn't find a command named \`/${query}\`. Run \`/help\` to list all commands.`,
          flags: MessageFlags.Ephemeral,
        });
      }

      const json = cmd.data.toJSON();
      const subcommands = (json.options || [])
        .filter((o) => o.type === 1)
        .map((o) => `• \`/${json.name} ${o.name}\` — ${o.description}`);

      const embed = createEmbed({
        color: BrandColors.PRIMARY,
        title: `/${json.name}`,
        description: json.description || "Context menu command",
        fields: [
          { name: "Category", value: cmd.category || "General", inline: true },
          { name: "Cooldown", value: `${cmd.cooldown || 0}s`, inline: true },
          ...(subcommands.length > 0
            ? [{ name: "Subcommands", value: subcommands.join("\n") }]
            : []),
        ],
      });

      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    const grouped = new Map();
    const contextMenus = [];

    for (const cmd of client.commands.values()) {
      const json = cmd.data.toJSON();
      if (json.type === ApplicationCommandType.Message || json.type === ApplicationCommandType.User) {
        contextMenus.push(`• **${json.name}** (Right-click message → Apps)`);
        continue;
      }

      const cat = cmd.category || "General";
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat).push(`\`/${json.name}\` — ${json.description}`);
    }

    const fields = [];
    for (const [cat, lines] of grouped.entries()) {
      fields.push({ name: cat, value: lines.sort().join("\n") });
    }

    if (contextMenus.length > 0) {
      fields.push({ name: "Right-Click Apps", value: contextMenus.join("\n") });
    }

    fields.push({
      name: "Chat Shortcuts & Auto-Responders",
      value:
        "• `!purge [count|all|soul|fredboat|help]` — Quick legacy cleanup\n" +
        "• TSM copypastas, meme triggers, and custom server triggers (manage with `/config`, `/trigger`, `/copypasta`)",
    });

    const embed = createEmbed({
      color: BrandColors.PRIMARY,
      title: `🤖 ${client.user.username} — Command Guide`,
      description: "Use `/help command:<name>` for details on any command.",
      fields,
      footer: "Tip: Server admins can toggle features anytime with /config",
    });

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
