# X2 by hand (#113). Terminal 1, in server/: npm run seed && npm start
# Terminal 2 (Git Bash, from the repository root): bash brief/pa4/evidence/24127233-x2/manual.sh
# then compare each block with its "expect" line.
B=http://localhost:3001/api
J='Content-Type: application/json'
H=brief/pa4/evidence/24127233-x2
tok() { curl -s -H "$J" -d "{\"email\":\"$1@clubflow.test\",\"password\":\"$1-demo\"}" $B/auth/login | node -pe 'JSON.parse(require("fs").readFileSync(0)).token'; }
X="Authorization: Bearer $(tok exec)"
say() { printf '\n--- %s\n' "$1"; }
call() { curl -s -w '\n%{http_code}' "$@" | node $H/short.cjs; }

say "R5 expect 201; A01-A07 proposed, A08 unassigned with a reason, no A12/A13"
call -H "$X" -H "$J" -d '{"date":"2026-11-07","start":"09:00","end":"12:00","slotMinutes":20}' $B/campaigns/sab-2026/schedule/generate
say "R7 expect 409 naming open applications, A12, A13, A08"
call -H "$X" -X POST $B/campaigns/sab-2026/schedule/confirm
say "R6 expect 200; A01 and A02 conflict, each naming the other"
call -X PATCH -H "$X" -H "$J" -d '{"rows":[{"applicationId":"A02","start":"2026-11-07T09:20:00+07:00","interviewerId":"u-int-comms","roomId":"r-b"}]}' $B/campaigns/sab-2026/schedule
say "R6 finding: the same application twice. Contract says refuse (400); X2 saw 200"
call -X PATCH -H "$X" -H "$J" -d '{"rows":[{"applicationId":"A03","start":"2026-11-07T10:00:00+07:00","interviewerId":"u-int-content","roomId":"r-a"},{"applicationId":"A03","start":"2026-11-07T10:20:00+07:00","interviewerId":"u-int-content","roomId":"r-a"}]}' $B/campaigns/sab-2026/schedule
say "S1 expect 401 (not signed in)"
call -H "$J" -d "{\"email\":\"' OR '1'='1\",\"password\":\"x\"}" $B/auth/login
say "S1 finding: NUL byte. X2 saw 500"
call -H "$J" -d '{"email":"a\u0000b@x.test","password":"x"}' $B/auth/login
say "S3 expect 401 and NO Access-Control-Allow-Origin line"
curl -si -H "Origin: http://attacker.example" $B/auth/me
echo
say "S2: stop the server, remove the JWT_SECRET line from server/.env, run: node src/server.js"
echo "expect: exit with 'Missing environment variable(s): JWT_SECRET'. Put the line back."
