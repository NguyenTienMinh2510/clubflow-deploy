# Sourced by the other scripts. A private PostgreSQL cluster on port 54750, used by nothing else.
REPO="D:/HCMUS/HK7/PTUDW/Project ClubFlow/clubflow"
PGBIN="C:/Program Files/PostgreSQL/17/bin"
X2="${X2:-$REPO/.local-test/x2-hand}"
export DATABASE_URL="postgres://x2hand@127.0.0.1:54750/x2hand"
export JWT_SECRET="EXAMPLE-x2-hand-only-secret-not-used-elsewhere"
export UPLOAD_DIR="$X2/uploads"
export PORT=3011
export APP_TODAY="2026-10-20T10:00:00+07:00"
unset PGHOST PGPORT PGDATABASE PGUSER PGPASSWORD
sql() { "$PGBIN/psql.exe" "$DATABASE_URL" -v ON_ERROR_STOP=1 -c "$1"; }
