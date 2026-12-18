const { Events, REST, Routes, ActivityType } = require("discord.js");
const { startReminderScheduler } = require("../utils/reminders");

function resolveActivityType(name = "Playing") {
  const normalized = String(name).trim().toLowerCase();
  const map = {
    playing: ActivityType.Playing,
    streaming: ActivityType.Streaming,
    listening: ActivityType.Listening,
    watching: ActivityType.Watching,
    competing: ActivityType.Competing,
    custom: ActivityType.Custom,
  };
  return map[normalized] ?? ActivityType.Playing;
}

module.exports = {
  name: Events.ClientReady,
  once: true,

  async execute(client) {
    const statusText = process.env.BOT_STATUS || "at Your Mom's House";
    const statusType = resolveActivityType(process.env.BOT_STATUS_TYPE || "Playing");

    client.user.setPresence({
      activities: [{ name: statusText, type: statusType }],
      status: "online",
    });

    console.log(
      `[Ready] Logged in as ${client.user.tag} across ${client.guilds.cache.size} server(s).`
    );
    console.log(
      `[Ready] Loaded ${client.commands.size} application command(s).`
    );

    // Register slash & context menu commands automatically
    if (process.env.SKIP_COMMAND_SYNC !== "true") {
      const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
      const guildId = process.env.DISCORD_GUILD_ID?.trim();

      try {
        if (guildId) {
          await rest.put(
            Routes.applicationGuildCommands(client.user.id, guildId),
            { body: client.commandPayload }
          );
          console.log(`[Commands] Synced ${client.commandPayload.length} command(s) to guild ${guildId}.`);
        } else {
          await rest.put(Routes.applicationCommands(client.user.id), {
            body: client.commandPayload,
          });
          console.log(`[Commands] Synced ${client.commandPayload.length} global command(s).`);
        }
      } catch (err) {
        console.error("[Commands] Failed to register commands:", err);
      }
    }

    // Start background reminder delivery loop
    client.reminderScheduler = startReminderScheduler(client, client.store);
  },
};
