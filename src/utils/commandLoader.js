const fs = require("fs");
const path = require("path");
const { Collection } = require("discord.js");

function walkJsFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkJsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function loadCommands(commandsDir = path.join(__dirname, "..", "commands")) {
  const commands = new Collection();
  const payload = [];

  for (const filePath of walkJsFiles(commandsDir)) {
    const command = require(filePath);
    if (!command?.data || typeof command.execute !== "function") {
      console.warn(`[Loader] Skipping invalid command file: ${filePath}`);
      continue;
    }

    const json = command.data.toJSON();
    const category = path.basename(path.dirname(filePath));
    const entry = {
      ...command,
      category: command.category || category,
      filePath,
    };

    if (commands.has(json.name)) {
      throw new Error(`Duplicate command name detected: "${json.name}" (${filePath})`);
    }

    commands.set(json.name, entry);
    payload.push(json);
  }

  return { commands, payload };
}

module.exports = {
  walkJsFiles,
  loadCommands,
};
