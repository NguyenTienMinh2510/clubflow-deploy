# Run once: a new database cluster and a detached worktree of main. Deletes nothing.
set -e
. "$(dirname "$0")/env.sh"
[ -e "$X2/pg" ] || "$PGBIN/initdb.exe" -D "$X2/pg" -U x2hand -A trust -E UTF8 >/dev/null
"$PGBIN/pg_ctl.exe" -D "$X2/pg" -o "-p 54750 -h 127.0.0.1" -l "$X2/pg.log" -w start
"$PGBIN/createdb.exe" -h 127.0.0.1 -p 54750 -U x2hand x2hand 2>/dev/null || true
git -C "$REPO" fetch -q origin
[ -e "$X2/main" ] || git -C "$REPO" worktree add -q --detach "$X2/main" origin/main
(cd "$X2/main/server" && npm ci --ignore-scripts --no-audit --no-fund)
[ ! -e "$X2/main/server/.env" ] && echo "ready: $(git -C "$X2/main" log --oneline -1)"
