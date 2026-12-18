const {
  SlashCommandBuilder,
  InteractionContextType,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const { BUILTIN_TRIGGERS } = require("../../config/defaults");
const { getEffectiveTriggers } = require("../../utils/triggers");
const { BrandColors, createEmbed, successEmbed, errorEmbed } = require("../../utils/embeds");

module.exports = {
  category: "Fun & Gaming",
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("trigger")
    .setDescription("Manage chat auto-reply triggers (V1 built-ins + custom server inside jokes)")
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((sub) =>
      sub.setName("list").setDescription("List all built-in and custom chat triggers")
    )
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Add a custom auto-reply trigger for this server")
        .addStringOption((opt) =>
          opt
            .setName("pattern")
            .setDescription("Phrase or word to watch for")
            .setMaxLength(60)
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("response")
            .setDescription("Message or GIF URL the bot replies with")
            .setMaxLength(1000)
            .setRequired(true)
        )
        .addIntegerOption((opt) =>
          opt
            .setName("chance")
            .setDescription("Trigger probability % (1-100, default 100)")
            .setMinValue(1)
            .setMaxValue(100)
            .setRequired(false)
        )
        .addStringOption((opt) =>
          opt
            .setName("match")
            .setDescription("How to match the pattern (default: contains)")
            .setRequired(false)
            .addChoices(
              { name: "Contains anywhere", value: "contains" },
              { name: "Whole word", value: "word" },
              { name: "Exact message", value: "exact" },
              { name: "Contains (ignore spaces)", value: "nospace" }
            )
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("toggle")
        .setDescription("Enable or disable any built-in or custom trigger by ID")
        .addStringOption((opt) =>
          opt.setName("id").setDescription("Trigger ID from /trigger list").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Delete a custom trigger by ID")
        .addStringOption((opt) =>
          opt.setName("id").setDescription("Custom trigger ID from /trigger list").setRequired(true)
        )
    ),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const guildData = client.store.getGuild(interaction.guildId);
    const defaultPct = Math.round((guildData.settings.chatTriggerChance ?? 0.1) * 100);

    if (sub === "list") {
      const all = getEffectiveTriggers(guildData);
      const builtins = all.filter((t) => t.builtin);
      const custom = all.filter((t) => !t.builtin);

      const fmt = (t) => {
        const pct = typeof t.chance === "number" ? `${Math.round(t.chance * 100)}%` : `${defaultPct}% (default)`;
        const status = t.enabled ? "🟢" : "🔴";
        return `${status} \`${t.id}\` — **${t.pattern}** (${t.matchMode}, ${pct})`;
      };

      const embed = createEmbed({
        color: BrandColors.INFO,
        title: "⚡ Chat Auto-Reply Triggers",
        description: guildData.settings.toggles.chatTriggers
          ? "Chat triggers are **enabled** in this server."
          : "⚠️ Chat triggers are currently **disabled** via `/config`.",
        fields: [
          {
            name: "Built-in V1 Triggers",
            value: builtins.map(fmt).join("\n"),
          },
          {
            name: `Custom Server Triggers (${custom.length})`,
            value:
              custom.length > 0
                ? custom.slice(-20).map(fmt).join("\n")
                : "_None yet — add one with `/trigger add`!_",
          },
        ],
      });

      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (sub === "add") {
      const pattern = interaction.options.getString("pattern", true).trim();
      const response = interaction.options.getString("response", true).trim();
      const chancePct = interaction.options.getInteger("chance") ?? 100;
      const matchMode = interaction.options.getString("match") ?? "contains";

      if (guildData.customTriggers.length >= 100) {
        return interaction.reply({
          embeds: [errorEmbed("Limit Reached", "Maximum 100 custom triggers per server.")],
          flags: MessageFlags.Ephemeral,
        });
      }

      const id = `tr-${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 4)}`;
      guildData.customTriggers.push({
        id,
        pattern,
        response,
        chance: chancePct / 100,
        matchMode,
        enabled: true,
        createdBy: interaction.user.id,
        createdAt: Date.now(),
      });
      client.store.saveGuild(interaction.guildId, guildData);

      return interaction.reply({
        embeds: [
          successEmbed(
            "Trigger Added",
            `Created \`${id}\`: when someone says **\`${pattern}\`** (${matchMode}, ${chancePct}% chance), I'll reply with:\n> ${response}`
          ),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === "toggle") {
      const id = interaction.options.getString("id", true).trim();

      const isBuiltin = BUILTIN_TRIGGERS.some((t) => t.id === id);
      if (isBuiltin) {
        const disabled = new Set(guildData.settings.disabledBuiltinTriggers || []);
        let nowEnabled;
        if (disabled.has(id)) {
          disabled.delete(id);
          nowEnabled = true;
        } else {
          disabled.add(id);
          nowEnabled = false;
        }
        guildData.settings.disabledBuiltinTriggers = [...disabled];
        client.store.saveGuild(interaction.guildId, guildData);

        return interaction.reply({
          embeds: [
            successEmbed("Trigger Updated", `Built-in trigger \`${id}\` is now **${nowEnabled ? "enabled 🟢" : "disabled 🔴"}**.`),
          ],
          flags: MessageFlags.Ephemeral,
        });
      }

      const custom = guildData.customTriggers.find((t) => t.id === id);
      if (!custom) {
        return interaction.reply({
          embeds: [errorEmbed("Not Found", `No trigger found with ID \`${id}\`. Run \`/trigger list\`.`)],
          flags: MessageFlags.Ephemeral,
        });
      }

      custom.enabled = !custom.enabled;
      client.store.saveGuild(interaction.guildId, guildData);

      return interaction.reply({
        embeds: [
          successEmbed("Trigger Updated", `Trigger \`${id}\` is now **${custom.enabled ? "enabled 🟢" : "disabled 🔴"}**.`),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    if (sub === "remove") {
      const id = interaction.options.getString("id", true).trim();
      const target = guildData.customTriggers.find((t) => t.id === id);

      if (!target) {
        return interaction.reply({
          embeds: [
            errorEmbed(
              "Not Found",
              `No custom trigger found with ID \`${id}\`. (To disable a built-in trigger, use \`/trigger toggle\`.)`
            ),
          ],
          flags: MessageFlags.Ephemeral,
        });
      }

      const canDelete =
        target.createdBy === interaction.user.id ||
        interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages);
      if (!canDelete) {
        return interaction.reply({
          embeds: [errorEmbed("Permission Required", "Only the trigger creator or a mod can delete it.")],
          flags: MessageFlags.Ephemeral,
        });
      }

      guildData.customTriggers = guildData.customTriggers.filter((t) => t.id !== id);
      client.store.saveGuild(interaction.guildId, guildData);

      return interaction.reply({
        embeds: [successEmbed("Trigger Removed", `Deleted custom trigger \`${id}\`.`)],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
