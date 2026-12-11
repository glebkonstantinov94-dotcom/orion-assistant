#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "ОРИОН · сборка и запуск"
# Порт можно переопределить: PORT=8080 ./start.sh
# Дома по умолчанию 53317: на этом ноутбуке 8080 блокируется UFW.
PORT="${PORT:-53317}"
export PORT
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
( sleep 2; xdg-open "http://localhost:${PORT}/admin" >/dev/null 2>&1 || true ) &

cd server
exec npm start
