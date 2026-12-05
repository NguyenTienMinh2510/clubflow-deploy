# Terminal 1. Reseeds the PRIVATE database, then starts main on port 3011. Ctrl+C stops it.
set -e
. "$(dirname "$0")/env.sh"
[ ! -e "$X2/main/server/.env" ] || { echo "stop: $X2/main/server/.env exists"; exit 1; }
cd "$X2/main/server"
node src/seed.js
echo "serving $DATABASE_URL on http://localhost:$PORT"
exec node src/server.js
