#!/usr/bin/env bash
set -euo pipefail

# Idempotent setup script for running Discord-Bot-V2 on a GCP Always Free e2-micro VM (Debian 12).
# Uses native Node.js 22 + systemd (ultra-lightweight ~60MB RAM) + 1GB swap safety cushion.

APP_DIR="/opt/discord-bot-v2"
DATA_DIR="/opt/discord-bot-v2/data"
REPO_URL="https://github.com/azshen23/Discord-Bot-V2.git"

echo "[1/5] Ensuring 1GB swapfile (prevents OOM on 1GB e2-micro)..."
if [ ! -f /swapfile ]; then
  fallocate -l 1G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "[2/5] Installing git, curl, and Node.js 22..."
apt-get update -y
apt-get install -y ca-certificates curl gnupg git
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

echo "[3/5] Cloning/updating repository at ${APP_DIR}..."
if [ ! -d "${APP_DIR}/.git" ]; then
  git clone "${REPO_URL}" "${APP_DIR}"
else
  git -C "${APP_DIR}" fetch origin main
  git -C "${APP_DIR}" reset --hard origin/main
fi

mkdir -p "${DATA_DIR}"
cd "${APP_DIR}"
npm ci --omit=dev

echo "[4/5] Writing systemd unit (/etc/systemd/system/discord-bot-v2.service)..."
cat >/etc/systemd/system/discord-bot-v2.service <<'EOF'
[Unit]
Description=Discord Bot V2 (Asian Boy)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=/opt/discord-bot-v2
EnvironmentFile=/opt/discord-bot-v2/.env
Environment=NODE_ENV=production
Environment=DATA_DIR=/opt/discord-bot-v2/data
ExecStart=/usr/bin/node /opt/discord-bot-v2/src/index.js
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable discord-bot-v2

if [ -f "${APP_DIR}/.env" ]; then
  echo "[5/5] Restarting discord-bot-v2 service..."
  systemctl restart discord-bot-v2
  systemctl status discord-bot-v2 --no-pager -l
else
  echo "[5/5] Setup complete! Create ${APP_DIR}/.env with DISCORD_TOKEN=... then run: sudo systemctl start discord-bot-v2"
fi
