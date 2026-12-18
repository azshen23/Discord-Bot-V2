#!/usr/bin/env bash
set -euo pipefail

read -rsp "Paste DISCORD_TOKEN and press Enter: " TOK </dev/tty
echo ""

if [ -z "${TOK}" ]; then
  echo "No token entered. Aborting."
  exit 1
fi

printf 'DISCORD_TOKEN=%s\nDATA_DIR=/opt/discord-bot-v2/data\nBOT_STATUS=at Your Mom'\''s House\n' "${TOK}" | \
  gcloud compute ssh discord-bot-v2 \
    --project=asian-boy-bot-v2 \
    --zone=us-west1-b \
    --quiet \
    --command='sudo tee /opt/discord-bot-v2/.env >/dev/null && sudo chmod 600 /opt/discord-bot-v2/.env && sudo systemctl restart discord-bot-v2'

unset TOK

echo "Waiting for bot to connect..."
sleep 4

gcloud compute ssh discord-bot-v2 \
  --project=asian-boy-bot-v2 \
  --zone=us-west1-b \
  --quiet \
  --command="sudo journalctl -u discord-bot-v2 -n 15 --no-pager"
