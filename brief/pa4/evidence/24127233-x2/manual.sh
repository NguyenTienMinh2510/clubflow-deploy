# Terminal 2: bash manual.sh <block>, with block = r5 r6 r7 r7ok s1 s2 s3. See GUIDE.md.
H="$(dirname "$0")"
. "$H/env.sh"
B=http://localhost:$PORT/api
J='Content-Type: application/json'
tok() { curl -s -H "$J" -d "{\"email\":\"$1@clubflow.test\",\"password\":\"$1-demo\"}" $B/auth/login | node -pe 'JSON.parse(require("fs").readFileSync(0)).token'; }
call() { curl -s -w '\n%{http_code}' "$@" | node "$H/short.cjs"; }
say() { printf '\n--- %s\n' "$1"; }
S=$B/campaigns/sab-2026/schedule
X="Authorization: Bearer $(tok exec)"
gen() { call -H "$X" -H "$J" -d '{"date":"2026-11-07","start":"09:00","end":"12:00","slotMinutes":20}' $S/generate; }
move() { call -X PATCH -H "$X" -H "$J" -d "{\"rows\":[$1]}" $S; }
row() { echo "{\"applicationId\":\"$1\",\"start\":\"2026-11-07T$2:00+07:00\",\"interviewerId\":\"$3\",\"roomId\":\"$4\"}"; }
case "$1" in
r5) say "R5 generate"; gen ;;
r6) say "A01 and A02 both to 09:00"; move "$(row A01 09:00 u-int-content r-a),$(row A02 09:00 u-int-comms r-b)"
    say "one interviewer twice: A03 to A01's time and interviewer, other room"; move "$(row A03 09:00 u-int-content r-b)"
    say "one room twice: A07 to 09:20 in r-a, where A06 is"; move "$(row A07 09:20 u-int-content r-a)"
    say "same application twice in one request"; move "$(row A03 10:00 u-int-content r-c),$(row A03 10:20 u-int-content r-c)" ;;
r7) say "confirm while conditions are not met"; call -H "$X" -X POST $S/confirm ;;
r7ok) say "setup only (SQL, private database): reject A08, A12, A13"
    sql "UPDATE applications SET status='rejected' WHERE id IN ('A08','A12','A13')"
    say "close applications"; call -H "$X" -X POST $B/executive/campaigns/sab-2026/close-applications
    say "generate"; gen
    say "confirm"; call -H "$X" -X POST $S/confirm
    say "change the schedule after confirm"; move "$(row A01 11:00 u-int-content r-a)"
    say "generate after confirm"; gen
    say "close applications after confirm"; call -H "$X" -X POST $B/executive/campaigns/sab-2026/close-applications ;;
s1) for v in "' OR '1'='1" "'; DROP TABLE users; --"; do say "sign-in with $v"; call -H "$J" -d "{\"email\":\"$v\",\"password\":\"$v\"}" $B/auth/login; done
    say 'sign-in with {"$ne": null}'; call -H "$J" -d '{"email":{"$ne":null},"password":{"$ne":null}}' $B/auth/login
    say "users table still there"; sql "SELECT count(*) FROM users"
    say "extra finding: NUL byte"; call -H "$J" -d '{"email":"a\u0000b@x.test","password":"x"}' $B/auth/login ;;
s2) say "env files ever committed"; git -C "$REPO" log --all --name-only --format= | grep -E '(^|/)\.env' | sort -u
    say "secret-looking lines in any commit"; git -C "$REPO" log --all -p | grep -nE "^\+.*(JWT_SECRET *[=:] *['\"]?[^E'\" \$]|postgres://[^ :]+:[^@ ]+@|JWT_SECRET *\|\|)" | cut -c1-160
    say "start without JWT_SECRET"; (cd "$X2/main/server" && env -u JWT_SECRET PORT=3012 node src/server.js); echo "exit code $?" ;;
s3) say "unknown origin"; curl -si -H "Origin: http://attacker.example" $B/auth/me
    echo; say "preflight"; curl -si -X OPTIONS -H "Origin: http://attacker.example" -H "Access-Control-Request-Method: GET" $B/auth/me ;;
*) echo "usage: bash manual.sh r5|r6|r7|r7ok|s1|s2|s3" ;;
esac
