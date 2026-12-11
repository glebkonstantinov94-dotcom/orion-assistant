#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "ОРИОН · сборка и запуск"
if [ ! -d server/node_modules ]; then
  echo "Устанавливаю зависимости сервера…"
  (cd server && npm install --no-audit --no-fund)
fi
if [ ! -d web/node_modules ]; then
  echo "Устанавливаю зависимости клиента…"
  (cd web && npm install --no-audit --no-fund)
fi

echo "Собираю клиент…"
(cd web && npm run build)

echo "Открываю пульт в браузере…"
( sleep 2; xdg-open "http://localhost:53317/admin" >/dev/null 2>&1 || true ) &

cd server
PORT="${PORT:-53317}" exec npm start
