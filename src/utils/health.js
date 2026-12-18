const http = require("http");

/**
 * Starts a tiny zero-dependency HTTP health endpoint when PORT is set (helpful for Railway/Docker).
 */
function startHealthServer(client) {
  const port = Number.parseInt(process.env.PORT, 10);
  if (!port || Number.isNaN(port)) {
    return null;
  }

  const server = http.createServer((req, res) => {
    if (req.url === "/health" || req.url === "/") {
      const ready = Boolean(client.isReady && client.isReady());
      res.writeHead(ready ? 200 : 503, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: ready ? "ok" : "starting",
          tag: client.user?.tag || null,
          guilds: client.guilds?.cache?.size ?? 0,
          pingMs: client.ws?.ping ?? -1,
          uptimeSec: Math.floor(process.uptime()),
        })
      );
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`[Health] Listening on http://0.0.0.0:${port}/health`);
  });

  return server;
}

module.exports = { startHealthServer };
