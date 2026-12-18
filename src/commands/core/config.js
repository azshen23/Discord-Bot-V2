const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  MessageFlags,
} = require("discord.js");
const { BrandColors, createEmbed, successEmbed, errorEmbed } = require("../../utils/embeds");

const FEATURE_LABELS = {
  tsmCopypasta: "TSM & Custom Copypastas",
  chatTriggers: "Chat Triggers (need 1, pog, this, ping & custom)",
  mentionReplies: "@Bot Mention Replies",
  prefixPurge: "Legacy !purge Prefix Command",
};

module.exports = {
  category: "Core",
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("config")
    .setDescription("View or update this server's bot settings and feature toggles")
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((sub) =>
      sub.setName("view").setDescription("Show current server settings")
    )
    .addSubcommand((sub) =>
      sub
        .setName("toggle")
        .setDescription("Enable or disable a bot feature in this server")
        .addStringOption((opt) =>
          opt
            .setName("feature")
            .setDescription("Feature to toggle")
            .setRequired(true)
            .addChoices(
              { name: "TSM & Custom Copypastas", value: "tsmCopypasta" },
              { name: "Chat Triggers (V1 + Custom)", value: "chatTriggers" },
              { name: "@Bot Mention Replies", value: "mentionReplies" },
              { name: "Legacy !purge Command", value: "prefixPurge" }
            )
        )
        .addBooleanOption((opt) =>
          opt.setName("enabled").setDescription("Turn feature on or off").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("chance")
        .setDescription("Set the random trigger chance % for built-in meme triggers (default 10%)")
        .addIntegerOption((opt) =>
          opt
            .setName("percent")
            .setDescription("Chance percentage (0-100)")
            .setMinValue(0)
            .setMaxValue(100)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("cooldown")
        .setDescription("Set per-channel cooldowns for auto-responders")
        .addStringOption((opt) =>
          opt
            .setName("type")
            .setDescription("Which cooldown to configure")
            .setRequired(true)
            .addChoices(
              { name: "Copypasta cooldown", value: "copypastaCooldownSec" },
              { name: "Chat trigger cooldown", value: "triggerCooldownSec" }
            )
        )
        .addIntegerOption((opt) =>
          opt
            .setName("seconds")
            .setDescription("Cooldown in seconds (0-300)")
            .setMinValue(0)
            .setMaxValue(300)
            .setRequired(true)
        )
    ),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const guildData = client.store.getGuild(interaction.guildId);

    if (sub === "view") {
      const s = guildData.settings;
      const toggleLines = Object.entries(FEATURE_LABELS).map(
        ([key, label]) => `${s.toggles[key] ? "🟢" : "🔴"} **${label}**`
      );

      const embed = createEmbed({
        color: BrandColors.INFO,
        title: `⚙️ Server Config — ${interaction.guild.name}`,
        fields: [
          { name: "Feature Toggles", value: toggleLines.join("\n") },
          {
            name: "Auto-Responder Tuning",
            value:
              `• Default random trigger chance: **${Math.round(s.chatTriggerChance * 100)}%**\n` +
              `• Copypasta cooldown: **${s.copypastaCooldownSec}s**\n` +
              `• Chat trigger cooldown: **${s.triggerCooldownSec}s**`,
          },
          {
            name: "Stored Server Data",
            value:
              `• Custom triggers: **${guildData.customTriggers.length}**\n` +
              `• Custom copypastas: **${guildData.customCopypastas.length}**\n` +
              `• Saved quotes: **${guildData.quotes.length}**`,
          },
        ],
      });

      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    // Mutating subcommands require Manage Guild
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      return interaction.reply({
        embeds: [errorEmbed("Permission Required", "You need the **Manage Server** permission to change bot config.")],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === "toggle") {
      const feature = interaction.options.getString("feature", true);
      const enabled = interaction.options.getBoolean("enabled", true);

      client.store.updateGuild(interaction.guildId, (data) => {
        data.settings.toggles[feature] = enabled;
      });

      return interaction.reply({
        embeds: [
          successEmbed(
            "Setting Updated",
            `**${FEATURE_LABELS[feature]}** is now **${enabled ? "enabled 🟢" : "disabled 🔴"}**.`
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === "chance") {
      const percent = interaction.options.getInteger("percent", true);
      client.store.updateGuild(interaction.guildId, (data) => {
        data.settings.chatTriggerChance = percent / 100;
      });

      return interaction.reply({
        embeds: [
          successEmbed(
            "Trigger Chance Updated",
            `Random built-in chat triggers now fire **${percent}%** of the time.`
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === "cooldown") {
      const type = interaction.options.getString("type", true);
      const seconds = interaction.options.getInteger("seconds", true);
      client.store.updateGuild(interaction.guildId, (data) => {
        data.settings[type] = seconds;
      });

      const label = type === "copypastaCooldownSec" ? "Copypasta" : "Chat trigger";
      return interaction.reply({
        embeds: [
          successEmbed(
            "Cooldown Updated",
            `${label} per-channel cooldown is now **${seconds}s**.`
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
