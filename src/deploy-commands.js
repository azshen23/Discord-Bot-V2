require("dotenv").config();

const path = require("path");
const { REST, Routes } = require("discord.js");
const { loadCommands } = require("./utils/commandLoader");

async function main() {
  const token = process.env.DISCORD_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;
  const guildArg = process.argv.find((a) => a.startsWith("--guild="));
  const forceGlobal = process.argv.includes("--global");
  const guildId = forceGlobal
    ? null
    : guildArg
    ? guildArg.split("=")[1]
    : process.env.DISCORD_GUILD_ID?.trim();

  if (!token) {
    console.error("Missing DISCORD_TOKEN in environment.");
    process.exit(1);
  }
  if (!clientId) {
    console.error(
      "Missing DISCORD_CLIENT_ID in environment. Set it in .env (or just start the bot — it auto-syncs on ready)."
    );
    process.exit(1);
  }

  const { payload } = loadCommands(path.join(__dirname, "commands"));
  const rest = new REST({ version: "10" }).setToken(token);

  console.log(
    `Deploying ${payload.length} command(s) ${guildId ? `to guild ${guildId}` : "globally"}...`
  );

  if (guildId) {
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
      body: payload,
    });
  } else {
    await rest.put(Routes.applicationCommands(clientId), {
      body: payload,
    });
  }

  console.log("Successfully deployed application commands.");
}

main().catch((err) => {
  console.error("Command deployment failed:", err);
  process.exit(1);
});
