require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { Client, GatewayIntentBits } = require("discord.js");
const { GuildStore } = require("./storage/store");
const { CooldownManager } = require("./utils/cooldowns");
const { loadCommands } = require("./utils/commandLoader");
const { startHealthServer } = require("./utils/health");

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error(
    "[Startup] Missing DISCORD_TOKEN environment variable. Copy .env.example to .env and add your bot token."
  );
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

// Shared services attached to client
client.store = new GuildStore(process.env.DATA_DIR);
client.cooldowns = new CooldownManager();

// Load all slash & context-menu commands recursively
const { commands, payload } = loadCommands(path.join(__dirname, "commands"));
client.commands = commands;
client.commandPayload = payload;

// Load all event handlers
const eventsDir = path.join(__dirname, "events");
for (const file of fs.readdirSync(eventsDir).filter((f) => f.endsWith(".js"))) {
  const event = require(path.join(eventsDir, file));
  if (!event?.name || typeof event.execute !== "function") continue;

  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
}

// Optional health check endpoint when PORT is set (Railway / Docker)
const healthServer = startHealthServer(client);

// Process resilience
process.on("unhandledRejection", (reason) => {
  console.error("[Process] Unhandled Promise Rejection:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[Process] Uncaught Exception:", err);
});

function shutdown(signal) {
  console.log(`[Shutdown] Received ${signal}, closing Discord client...`);
  client.reminderScheduler?.stop();
  healthServer?.close();
  client.destroy();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

client.login(token).catch((err) => {
  console.error("[Startup] Failed to login to Discord:", err.message);
  if (/disallowed intents/i.test(err.message)) {
    console.error(
      "[Startup] Enable 'Message Content Intent' in the Discord Developer Portal -> Bot -> Privileged Gateway Intents."
    );
  }
  process.exit(1);
});
