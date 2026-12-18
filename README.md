# Discord Bot V2

A modern, beefed-up friend-server Discord bot built on **discord.js v14** — combining everything from the original Go bot (`azshen23/Discord-Bot`) with interactive slash commands, button UIs, right-click message context menus, persistent storage, Railway deployment, and optional **[SaseQ/discord-mcp](https://github.com/SaseQ/discord-mcp)** support.

---

## Features

### Ported & Upgraded from V1 (`Discord-Bot`)
- **Smart `/purge` + Legacy `!purge`**: Bulk-deletes recent messages (<14 days) with automatic fallback for older messages, always protects pinned messages, and preserves V1 presets (`self`, `soul`, `fredboat`, `bots`, `all`, or any `@user`).
- **TSM & Custom Copypastas**: All 15 classic League/TSM esports copypastas auto-trigger on `tsm` (with per-channel anti-spam cooldowns), plus `/copypasta add` to create custom server packs.
- **Chat Auto-Reply Triggers**: Built-in V1 meme triggers (`need 1`, `pog`, `this`, `ping`, `@bot` mentions) with configurable probability + `/trigger add` for custom inside jokes.
- **Custom Presence**: Defaults to `Playing at Your Mom's House` (configurable via `BOT_STATUS` / `BOT_STATUS_TYPE`).
- **Per-Server Live Config (`/config`)**: Toggle any feature on/off and tune probabilities/cooldowns right inside Discord.

### Friend-Server & Gaming Fun
- **`/lfg`** — Interactive squad & ready-up lobbies (Join / Fill / Leave / Ping Squad / Close) that automatically ping everyone when the squad fills up.
- **`/teams`** — In-house custom game team randomizer. Pulls everyone from your **Voice Channel** automatically (or a custom name list), supports 2–6 teams, optional **League of Legends role assignment** (`Top / Jungle / Mid / ADC / Support`), and live **Reroll** / **Toggle Roles** buttons.
- **`/poll`** — Live interactive button polls with visual progress bars, single- or multi-select voting, and a Close Poll button.
- **`/quote` + Right-Click `Apps → Save Quote`** — Out-of-context quote board! Save quotes via slash command or by right-clicking any message in Discord, with jump links and a **Another Quote** reroll button.
- **`/remind`** — Persistent reminders (`15m`, `2h30m`, `1d`) that survive bot restarts.
- **`/roll`**, **`/coinflip`**, **`/8ball`**, **`/choose`** — RPG dice roller (`2d20+5`, nat 20/1 highlights), multi-coin flips, Magic 8-Ball, and random tie-breaker.
- **`/ping`**, **`/hello`**, **`/help`** — Latency/uptime diagnostics and auto-generated command directory.

---

## Discord Developer Portal Setup (Important for Modern Discord)

Discord tightened bot requirements after 2022. Make sure these are enabled for your bot at https://discord.com/developers/applications:

1. **Privileged Gateway Intents** (`Bot` tab):
   - Enable **Message Content Intent** (required for TSM copypastas, chat triggers, and legacy `!purge`).
2. **OAuth2 Invite Link** (`OAuth2 → URL Generator`):
   - **Scopes**: `bot` and `applications.commands`
   - **Bot Permissions**: `View Channels`, `Send Messages`, `Embed Links`, `Read Message History`, `Manage Messages` (needed for `/purge` on other users/bots).

---

## Local Development

```bash
cp .env.example .env
# Edit .env and add DISCORD_TOKEN (and optionally DISCORD_GUILD_ID for instant slash command sync)

npm install
npm run dev
```

### Useful Scripts
- `npm start` — Run in production mode
- `npm run dev` — Run with `nodemon` auto-reload
- `npm run deploy-commands` — Manually sync slash & context-menu commands (`--global` or `--guild=<id>`)
- `npm test` — Run the built-in Node test suite

---

## Deploying on Railway

This repo includes `railway.json` and a `Dockerfile`:

1. Connect `Discord-Bot-V2` to a Railway project.
2. Add environment variables in Railway:
   - `DISCORD_TOKEN` (required)
   - `DATA_DIR=/app/data` (recommended)
   - `BOT_STATUS` (optional, default: `at Your Mom's House`)
3. **(Recommended)** Attach a **Railway Volume** mounted at `/app/data` so saved quotes, custom triggers, custom copypastas, polls, and reminders persist across redeploys.
4. Optional health check: if Railway provides `PORT`, the bot automatically exposes `GET /health`.

---

## Using `SaseQ/discord-mcp` Alongside This Bot

[SaseQ/discord-mcp](https://github.com/SaseQ/discord-mcp) lets AI assistants (Antigravity, Claude, Cursor, etc.) directly read channels, post messages, and manage your Discord server via MCP.

This repo includes an optional `mcp` profile in `docker-compose.yml`:

```bash
# Run both the bot and SaseQ/discord-mcp together
docker compose --profile mcp up -d

# Verify discord-mcp health
curl -fsS http://localhost:8085/actuator/health
```

Then connect your MCP client to:
```json
{
  "mcpServers": {
    "discord": {
      "url": "http://localhost:8085/mcp"
    }
  }
}
```

> **Tip:** By default `discord-mcp` reuses `DISCORD_TOKEN` from `.env`. If you prefer to keep bot gateway sessions separate, set `DISCORD_MCP_TOKEN` in `.env` with a second bot token.
