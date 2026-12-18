const { Events, MessageFlags } = require("discord.js");
const { errorEmbed } = require("../utils/embeds");

const BUTTON_ROUTERS = {
  teams: require("../commands/fun/teams"),
  lfg: require("../commands/fun/lfg"),
  poll: require("../commands/fun/poll"),
  quote: require("../commands/fun/quote"),
};

async function safeReplyError(interaction, message) {
  const payload = {
    embeds: [errorEmbed("Something went wrong", message)],
    flags: MessageFlags.Ephemeral,
  };
  try {
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload);
    } else {
      await interaction.reply(payload);
    }
  } catch (err) {
    console.error("[Interaction] Failed to send error response:", err.message);
  }
}

module.exports = {
  name: Events.InteractionCreate,
  once: false,

  async execute(interaction, client) {
    // 1. Slash commands & Context Menu commands
    if (interaction.isChatInputCommand() || interaction.isMessageContextMenuCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;

      // Per-user cooldown check
      if (command.cooldown && command.cooldown > 0) {
        const key = `cmd:${interaction.commandName}:${interaction.user.id}`;
        const { allowed, remainingMs } = client.cooldowns.consume(
          key,
          command.cooldown * 1000
        );
        if (!allowed) {
          const waitSec = (remainingMs / 1000).toFixed(1);
          return interaction.reply({
            content: `⏳ Easy there! Try \`/${interaction.commandName}\` again in **${waitSec}s**.`,
            flags: MessageFlags.Ephemeral,
          });
        }
      }

      try {
        await command.execute(interaction, client);
      } catch (err) {
        console.error(`[Command:${interaction.commandName}] Error:`, err);
        await safeReplyError(
          interaction,
          "There was an unexpected error running this command."
        );
      }
      return;
    }

    // 2. Interactive Buttons (teams, lfg, poll, quote)
    if (interaction.isButton()) {
      const parts = interaction.customId.split(":");
      const prefix = parts[0];
      const handler = BUTTON_ROUTERS[prefix];
      if (!handler || typeof handler.handleButton !== "function") return;

      try {
        await handler.handleButton(interaction, parts, client);
      } catch (err) {
        console.error(`[Button:${interaction.customId}] Error:`, err);
        await safeReplyError(
          interaction,
          "Couldn't process that button click. Please try again."
        );
      }
    }
  },
};
