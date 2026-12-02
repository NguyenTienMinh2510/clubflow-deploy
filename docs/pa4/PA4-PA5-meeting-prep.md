# PA#4–PA#5 — Kế hoạch chi tiết và nội dung họp ClubFlow

**Hạn nộp cả hai:** thứ Hai 07/12/2026, 22:00 (UTC+7). **Hạn prep:** 01/12, 22:00. Hoàn thành và nộp PA#3 trước (30/11, 22:00) rồi mới làm prep. Hạn prep không phải lịch họp hay hạn hoàn thành backend.

- [Classroom PA#4 — Back end in Express](https://classroom.google.com/c/ODg3NzU5NzcwNzk5/a/OTAwODAyNjg3NDc1/details) (7%)
- [Classroom PA#5 — Harness and AI dossier](https://classroom.google.com/c/ODg3NzU5NzcwNzk5/a/OTAwODAyNjU4ODQx/details) (5%)

Minh dùng [kịch bản dẫn họp](PA4-PA5-meeting-script.md) và [phần prep cá nhân](PA4-PA5-minh-prep.md). Tài liệu này là bản đọc chung. Mọi phân công, lệnh, tên file và ngày bên dưới là **đề xuất**, chỉ thành quyết định khi ghi vào biên bản (mục 10).

**Cách đọc:** mục 1–4 để hiểu đề (15 phút). Mục 5 là các giai đoạn cả nhóm đi qua. Mục 6 là việc của từng người, đọc kỹ phần của mình. Mục 7–8 là cách làm một vòng việc với assistant và cách giữ harness. Mục 9 là thứ mang tới họp.

## 1. Hai bài này làm gì?

- **PA4:** thay mock bằng server Express và DB thật, **không viết lại React**. Các vai Executive, Applicant, Interviewer đi đủ C1–C11 trên `client/dist/`. Server tự chặn sai quyền và sai nghiệp vụ dù request không đi qua UI (R1–R8), và đóng năm lỗ bảo mật S1–S5. Thầy restart server để xem dữ liệu còn hay không.
- **PA5:** hồ sơ về harness: rules file, gates (formatter, linter, test, CI) và `AI-LOG.md`. Thầy chấm **lịch sử Git**, không chấm lời kể: gate phải chạy được, phải từng đỏ, sự cố phải có commit thật. Zip PA5 là bản demo PA6.

### Việc phải làm ngay, trước khi PA3 kết thúc

PA5 cần `checks/ci-runs.png` có run **từ hơn một mốc**, có run đỏ rồi commit sửa thành xanh, và lịch sử harness "được làm trong học kỳ". Hiện repo **chưa có CI, chưa có formatter, chưa có test**; chỉ có `npm run lint` (`oxlint`) trong `client/`. Nếu đợi tới 02/12 mới dựng CI thì mọi run đều thuộc PA4 và mất điểm tiêu chí 2 của PA5.

Đề xuất (giai đoạn G0, mục 5): Minh thêm CI chạy các gate **đã có** (`lint`, `build` của client) trong một PR riêng trước 30/11, không đụng code của ai. Formatter để sau khi nộp PA3, vì format lại cả `client/` sẽ xung đột với các PR đang mở.

## 2. Rubric và cách lấy điểm

### 2.1. PA4 (100 điểm)

| # | Tiêu chí | Điểm | Lấy đủ điểm khi |
|---|---|---:|---|
| 1 | Contract đúng | 15 | Mọi endpoint trong `docs/api/README.md` trả đúng status và tên trường. POST/PUT/PATCH thiếu trường, sai kiểu, quá giới hạn → `400` có thông báo từng trường. ID không có → `404`. JSON hỏng → `400`, không `500`. Mọi thay đổi từ PA3 có dòng `## Changes` commit **trước** code. |
| 2 | R1–R8 | 15 | Cả tám luật đúng khi gửi thẳng API, lý do từ chối nằm trong error shape. Hay hỏng nhất: R5 (interviewer khác vị trí, hai buổi một phòng) và R7 (lịch đã chốt vẫn sửa được). |
| 3 | C1–C11 trên API thật | 10 | Đi đủ bước trên `client/dist/`. Dữ liệu còn sau restart. Lý do của server (Unassigned, Conflict 09:00–09:20, confirm bị từ chối) hiện trên màn. `401` đưa về sign-in kèm thông báo. Upload và mở CV được với người có quyền. |
| 4 | Cấu trúc, DB, seed | 5 | `server/src/` chia routes, middleware, data access, **một** module đọc env. Schema trong repo. `npm run seed` cho cùng trạng thái trên DB rỗng và DB đã seed. Chỉ đọc `DATABASE_URL`. |
| 5 | Sign-in, JWT, roles | 10 | JWT ký bằng `JWT_SECRET`, `exp` ≤ 24 giờ. `401` cho: không token, token ký secret khác, `alg: none`, token hết hạn, payload bị sửa. Sai mật khẩu và email lạ trả **cùng** câu trả lời. Vai từ token, không từ body. Không lưu mật khẩu dạng chữ. |
| 6 | S1–S5 | 15 | 3 điểm mỗi lỗ; xem bảng mục 6.4. |
| 7 | Tests | 10 | `npm test` pass offline trong 5 phút. Mỗi R và S có ít nhất một test, tên bắt đầu bằng mã (`R3 second application for the same position returns 409`), gửi HTTP thật. **Test commit trước code** và đỏ ở commit đó. Không sửa/xoá/skip test để pass. |
| 8 | Brief và rules file | 5 | `brief.md` là prompt thật, có: contract, R1–R8, S1–S5, thứ tự test đỏ → commit → code, câu "không sửa test, contract hay seed để pass — dừng lại và báo", DB, thư viện, biến env, cách kiểm tra xong. Rules file có stack server và never list. |
| 9 | AI log | 10 | Mục `## PA4`, mỗi task một entry, ít nhất **hai** entry ghi assistant sai ở đâu, **test nào bắt được**, đã bảo nó gì. Ghi cách kiểm tra assistant không làm yếu test (`git diff -- server/test`). |
| 10 | Lịch sử commit | 5 | Contract và test của mỗi rule commit trước code. Ít nhất một commit mỗi resource/rule. Commit trước mỗi lần nhờ assistant. |

**Thầy chạy thế nào** (làm y như vậy ở giai đoạn G5):

1. `npm ci --ignore-scripts` trong `server/`. Gói cần script cài đặt (`bcrypt`, `sharp`, `better-sqlite3`, ORM tải engine) **không chạy được**. Dùng `bcryptjs` hoặc `crypto.scrypt`.
2. Sau đó ngắt mạng. Container `node:22-slim`, 1 CPU, 1 GB, cạnh `postgres:17`. Server phải trả lời trong 30 giây sau `npm start`.
3. Copy `.env.example` thành `.env`, chỉ đổi `PORT=3001`, `DATABASE_URL`, `JWT_SECRET`. Biến khác giữ giá trị mẫu, nên giờ demo (`APP_TODAY`) phải nằm trong `.env.example`.
4. `npm test` trên DB **rỗng**.
5. DB mới → `npm run seed` → `npm start`. **Trước mỗi file contract và mỗi check, thầy dừng server, seed lại, start lại.** Mỗi file và mỗi check phải tự đứng được từ seed mới.
6. Mở `client/dist/` qua static server, đi C1–C11, restart **không seed**, xem dữ liệu còn không.
7. Đọc `server/src/`, test và toàn bộ lịch sử mọi nhánh.

### 2.2. PA5 (100 điểm)

| # | Tiêu chí | Điểm | Lấy đủ điểm khi |
|---|---|---:|---|
| 1 | Rules file và lịch sử | 15 | Đọc trong 2 phút. Có stack, lệnh (trùng với `HARNESS.md`), quy ước, never list **riêng cho ClubFlow**. Lịch sử cho thấy nó đổi trong học kỳ; ít nhất **hai dòng** truy được về một sự cố hoặc một entry AI log. |
| 2 | Gates chạy và có thể fail | 25 | Formatter check, linter, test, mỗi cái một lệnh, pass trên tag `final` ở bản sạch. CI chạy **cùng lệnh** mỗi push. Ảnh CI có run của hơn một mốc, có run đỏ rồi commit sửa xanh. Mỗi gate ghi một run/commit nó từng đỏ. Làm yếu gate để lấy xanh (xoá/skip test, nới assertion, tắt rule lint, `eslint-disable`) **tụt một bậc**, trừ khi lý do ghi trong `HARNESS.md` hoặc commit message. |
| 3 | Self-review | 25 | Ít nhất **3 sự cố, từ ít nhất 2 mốc**. Mỗi sự cố: assistant làm sai gì, check nào bắt (gate, CI, test, trình duyệt ở một độ rộng, DevTools, người đọc diff), commit sửa, rule thêm sau đó hoặc vì sao không cần. Ít nhất một sự cố do **gate tự động** bắt. |
| 4 | `AI-LOG.md` cả dự án | 20 | Một file ở gốc, đủ mọi mốc từ PA2, có ngày, theo thứ tự. Entry đã nộp ở PA2–PA4 **giữ nguyên**; sửa thì thêm dòng mới có ngày. Changed/Rejected cụ thể, tìm được trong commit. File lớn dần theo thời gian. Ai cũng có entry. |
| 5 | Human gates | 10 | Liệt kê các bước không hoàn tác bằng một lệnh, ai làm, ghi ở đâu. Nêu ít nhất một việc nhóm không giao cho assistant, kèm entry `Tool: none` hoặc Rejected tương ứng. Không secret nào từng bị commit. |
| 6 | Lịch sử commit harness | 5 | Mỗi thay đổi rules file, gate, AI log là commit riêng, làm trong đúng mốc, message nói đổi gì và vì sao. |

Thầy checkout `final` ở thư mục mới, làm theo *How to run them*, so output với `checks/gates-final.txt`, đọc `git log --follow -p` của rules file, gate, test, AI log, mở mọi commit `HARNESS.md` nêu, và **so `AI-LOG.md` với zip PA2–PA4 đã nộp**. Lịch sử và `HARNESS.md` mâu thuẫn thì lịch sử thắng.

### 2.3. Điều cấm (cả hai bài)

- Không tạo sự cố giả, không cố ý làm đỏ gate để có ảnh, không dựng lại lịch sử sau khi xong việc.
- Không viết lại entry AI log đã nộp. Không sửa test, contract hay seed để pass.
- Không commit `.env`, CV thật, chuỗi kết nối có mật khẩu thật. Không `cors()` mở mọi origin.

## 3. Nộp những gì?

| Bài | Thành phần |
|---|---|
| PA4 | `server/` (`package.json`, `package-lock.json`, `.env.example`, `src/`, `test/`, schema, seed), `docs/api/` cập nhật, `client/dist/` build lại, rules file có phần server, `BACKEND.md` (9 mục), `brief.md` (prompt PA4 thật, thay bản PA3), `AI-LOG.md` thêm `## PA4`, `SELF_ASSESSMENT_REPORT.md` của PA4. |
| PA5 | Bản final (front + back), rules file, cấu hình gate (formatter, linter, test, `.github/workflows/`), `HARNESS.md` (7 mục), `AI-LOG.md` cả dự án, `checks/gates-final.txt`, `checks/ci-runs.png`, `SELF_ASSESSMENT_REPORT.md` của PA5, tag `final`. |

Zip cả thư mục repo **có `.git`**, không `node_modules/`, không `.env`, không CV đã upload; giữ `client/dist/`. Tên zip `24127014-24127079-24127233_<tổng tự chấm>.zip`. Tài liệu nộp và tên test viết tiếng Anh.

**Hai zip cùng repo — đề xuất đóng gói (chốt trong họp):** cả hai cần `SELF_ASSESSMENT_REPORT.md` ở gốc nhưng nội dung khác nhau.

1. Commit báo cáo PA4, `git tag pa4`, zip PA4 từ commit đó.
2. Commit báo cáo PA5 (thay nội dung file), `git tag final`, chạy gates ở bản sạch, zip PA5.

## 4. Kiến thức sẽ dùng (đọc lướt, không học trước)

- **Express:** request đi qua route → middleware xác thực → kiểm tra dữ liệu → nghiệp vụ → DB → một error handler cuối cùng trả error shape, không lộ stack.
- **JWT:** `jwt.sign({ sub, role }, JWT_SECRET, { expiresIn: '8h' })` khi đăng nhập; `jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })` ở middleware. Chỉ `verify`, không `decode`.
- **PostgreSQL với `pg`:** luôn dùng tham số `pool.query('SELECT … WHERE id = $1', [id])`. Tên cột sort/filter so với danh sách cho phép, không ghép chuỗi.
- **Transaction:** Confirm lịch và Publish kết quả ghi nhiều bảng; bọc trong `BEGIN … COMMIT` để lỗi giữa chừng không lưu dở.
- **Multer:** `memoryStorage` + `limits.fileSize = 5 MB`; kiểm tra 5 byte đầu là `%PDF-`; tên file do server tạo (`crypto.randomUUID() + '.pdf'`), ghi vào `UPLOAD_DIR`; trả file bằng `Content-Type: application/pdf`.
- **Test bằng `node:test`** (có sẵn trong Node, không cần thư viện): mở app ở cổng ngẫu nhiên rồi gửi `fetch` thật.

```js
// server/test/r3-one-application-per-position.test.js — ví dụ hình dạng, chưa phải code thật
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, login } from './helpers.js';

let srv;
before(async () => { srv = await startTestServer(); }); // reset DB + seed + listen(0)
after(() => srv.close());

test('R3 second application for the same position returns 409', async () => {
  const token = await login(srv, 'studentA');
  const res = await fetch(`${srv.url}/api/applications`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: /* đơn Content hợp lệ */ });
  assert.equal(res.status, 409);
  assert.equal((await res.json()).error.details.applicationId, 'A01'); // theo error shape của contract
});
```

- Các file test dùng chung một DB, nên chạy tuần tự: `node --test --test-concurrency=1 test/`.
- **"Viết test trước" nghĩa là:** commit test, chạy, thấy nó **đỏ vì đúng lý do** (luật chưa có), rồi mới nhờ viết code. Test chỉ đỏ vì route chưa tồn tại (`404`) **không tính**. Cách tránh: trong cùng test, gửi thêm request hợp lệ phải thành công, để test chỉ pass khi route có thật và luật có thật.

## 5. Các giai đoạn nhóm đi qua

Mỗi giai đoạn có **cổng ra**: chưa đạt cổng thì không sang giai đoạn sau. Ngày là đề xuất.

| GĐ | Thời gian | Mục tiêu | Cổng ra |
|---|---|---|---|
| G0 | 23–30/11 (song song PA3) | Bắt đầu lịch sử harness | CI chạy trên mỗi push; mỗi người ghi sự cố PA3 ngay khi xảy ra |
| G1 | 30/11–01/12 | Nộp PA3, prep, họp | Biên bản chốt stack, seed, owner, ngày |
| G2 | 02/12 | Nền chung + contract PA4 | `npm run seed` chạy hai lần ra cùng trạng thái; helper test chạy; contract đã ghi `## Changes` |
| G3 | 02–04/12 | Từng rule theo vòng test đỏ → code | Mỗi R/S có test đã từng đỏ; `npm test` xanh trên CI |
| G4 | 05/12 | Tích hợp và cross-check | Từng file contract pass trên seed mới; C1–C11 đi được trên `dist`; dữ liệu còn sau restart |
| G5 | 06/12 | Hồ sơ và diễn tập như thầy chấm | `BACKEND.md`, `HARNESS.md`, AI log, báo cáo tự chấm xong; bản sạch offline pass |
| G6 | 07/12 trước 18:00 | Đóng gói và nộp | Hai zip đã kiểm tra, nộp trước hạn nội bộ |

### G0 — Bắt đầu lịch sử harness (23–30/11, song song PA3)

**Vì sao làm bây giờ:** PA5 cần CI run của hơn một mốc và lịch sử rules/AI log lớn dần. Lịch sử không tạo lại được.

| Ai | Làm gì | Cách làm |
|---|---|---|
| Minh | Thêm `.github/workflows/gates.yml` chạy `npm ci`, `npm run lint`, `npm run build` trong `client/` mỗi push và PR | Nhánh `chore/<issue>-ci-gates`, một commit chỉ chứa workflow, PR riêng, Anh review. Không đổi code client. Run đỏ thật thì giữ nguyên lịch sử, sửa bằng commit mới. |
| Cả ba | Ghi sự cố PA3 ngay khi gặp | Khi assistant làm sai và một check bắt được: ghi vào entry AI log của mình (Changed/Rejected nêu commit) và ghi hash commit sửa. Đây là nguồn cho Self-review. |
| Cả ba | Khi thêm dòng vào `CLAUDE.md` vì một sự cố | Nhắn Minh. Minh commit riêng dòng đó, message nêu sự cố (`docs(rules): never X, after <sự cố> in <commit>`). |

Không làm ở G0: formatter (xung đột PR PA3), server, test backend.

### G1 — Nộp PA3, prep, họp (30/11–01/12)

1. 30/11 22:00: nộp PA3 (zip PA3 giữ lại một bản; PA5 so AI log với nó).
2. Ngay sau đó Minh thêm formatter cho `client/` trong một PR riêng (xem G2 bước 4), khi không còn PR PA3 mở.
3. Mỗi người làm prep trên issue của mình (mục 9), hạn 01/12 22:00.
4. Họp (đề xuất tối 01/12, nếu không đủ người thì sáng 02/12), chốt các mục ở biên bản. Sau họp Minh tạo issue triển khai.

### G2 — Nền chung và contract (02/12)

Thứ tự, vì người sau phụ thuộc người trước:

1. **Minh — khung server** (sáng 02/12), mỗi bước một commit:
   - `server/package.json`: `express`, `pg`, `jsonwebtoken`, `multer`, `bcryptjs`; dev: `oxlint`, `prettier`. Kiểm tra `npm ci --ignore-scripts` chạy được trước khi commit lockfile. Script: `start`, `seed`, `test`, `lint`, `format:check`.
   - `src/config.js`: đọc mọi biến env ở **một chỗ**; thiếu `JWT_SECRET` hoặc `DATABASE_URL` thì in lỗi và `process.exit(1)` (S2).
   - `src/app.js` (`createApp()`, không listen), `src/server.js` (listen `PORT`), `src/db.js` (pool), `src/errors.js` (lỗi có status + error handler + 404 + JSON hỏng → 400).
   - `src/middleware/auth.js`: `requireAuth`, `requireRole(...roles)`.
   - `.env.example`: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `UPLOAD_DIR`, `APP_TODAY`, giá trị mẫu không phải secret.
2. **Minh — schema và seed** (cần cột từ Anh và Sơn, gửi trong họp):
   - `server/db/schema.sql`: `DROP TABLE IF EXISTS … CASCADE` rồi `CREATE TABLE`, khoá ngoại, `UNIQUE (applicant_id, position_id)` cho R3, một interview mỗi đơn, một assessment mỗi interview.
   - `server/src/seed.js`: chạy schema trong transaction rồi insert. Mật khẩu băm bằng `bcryptjs`. Có `exec`, `studentA` (A01 Content, A02 Communications), `studentB` (một đơn), `int-content`, `int-comms`, A01 có private note. Không ai vừa là ứng viên vừa là interviewer. Không dữ liệu sinh viên thật.
   - Kiểm tra: chạy `npm run seed` hai lần, đếm bản ghi các bảng, phải giống nhau.
3. **Minh — helper test** `server/test/helpers.js`: `startTestServer()` (seed DB + `createApp().listen(0)`), `login(srv, name)`, `authHeader(token)`. Commit sớm để Anh và Sơn viết test.
4. **Minh — formatter + CI cho server:** thêm `prettier` cho `client/`, một commit `style: format client with prettier` chỉ chứa thay đổi format (không đổi logic), rồi commit riêng thêm bước `format:check` vào CI. Thêm job server có service `postgres:17` chạy `format:check`, `lint`, `test`.
5. **Anh và Sơn — contract** (song song bước 1–3, không cần server):
   - Rà file của mình theo seed mới: ID đơn mới **tăng một** vì `studentB` có đơn sẵn; sửa ví dụ và ghi `## Changes` (ngày, đổi gì, vì sao).
   - Mỗi file phải chạy một mình từ seed mới: trạng thái nào seed không có thì thêm request tạo nó ở đầu file, ghi một dòng dưới `## Changes`.
   - Bổ sung ví dụ lỗi cần cho tiêu chí 1: thiếu trường → 400 từng trường; ID lạ → 404.
   - Commit contract **trước** mọi code của endpoint đó. PR có người dùng endpoint làm reviewer.
6. Minh cập nhật `docs/api/README.md` và bảng Demo accounts thêm `studentB` (trong `BACKEND.md`).

**Cổng ra G2:** seed lặp lại đúng; `node --test` chạy được một test mẫu; CI có job server; contract 01–07 đã ghi `## Changes` cho mọi thay đổi.

### G3 — Từng rule theo vòng test đỏ → code (02–04/12)

Mỗi người làm resource của mình (mục 6), **mỗi rule đi đúng một vòng ở mục 7**. Ba người làm file khác nhau nên song song được. Thứ tự trong mỗi resource: route đọc (GET) → route ghi → luật R → lỗ S.

Điểm giao phải xong sớm vì người khác chờ:

| Cần gì | Người làm | Người chờ | Hạn đề xuất |
|---|---|---|---|
| Helper `startTestServer`, `login` | Minh | Anh, Sơn | trưa 02/12 |
| Bảng `campaigns`, `positions`, slots, phòng, interviewer có dữ liệu seed | Minh (theo cột Anh đưa) | Sơn (R2 slots), Minh (R5) | 02/12 |
| Shortlist/Reject API (04) | Sơn | Minh (R5 chỉ xếp Shortlisted) | 03/12 |
| Confirm tạo interview và trạng thái Confirmed (05) | Minh | Sơn (R8 assessment, S4 int-comms) | 03/12 |
| Hàm chung `assertNotConfirmed(campaignId)` trả 409 | Minh | Anh (sửa campaign/setup), Sơn (sửa đơn) — R7 | 03/12 |

Mỗi tối: mỗi người push nhánh, mở PR, người review đọc diff `server/test` trước tiên. Merge xong thì CI trên `main` phải xanh.

**Cổng ra G3:** mỗi mã R1–R8, S1–S5 có ít nhất một test tên bắt đầu bằng mã đó; với mỗi test, `git log` cho thấy commit test đứng trước commit code; `npm test` xanh trên CI.

### G4 — Tích hợp và cross-check (05/12)

1. **Contract từng file trên seed mới** (Minh chạy, mỗi owner sửa lỗi file mình). Với mỗi file `01`…`07`: dừng server → `npm run seed` → `npm start` → `node tools/contract-check.mjs --base http://localhost:3001 --only <file>.md`. Thử cả `--strict-values` và đọc các dòng `note`.
2. **Checks trong `BACKEND.md`:** mỗi owner chạy check của mình từ seed mới.
3. **C1–C11 trên `client/dist/`:** `npm run build` trong `client/`, chạy server, `npx vite preview`, đi hết bằng demo accounts. Sau đó restart server **không seed** và xem dữ liệu còn. Restart với `JWT_SECRET` khác, mở trang: phải về sign-in kèm thông báo.
4. **Cross-check** giữ cặp như PA3: Anh kiểm phần Sơn, Sơn kiểm phần Minh, Minh kiểm phần Anh. Mỗi người gửi tay các request của R/S bên kia (dùng `curl` hoặc file `.http`), ghi kết quả vào issue. Lỗi tìm được: sửa bằng PR mới, và nếu do assistant thì đó là một sự cố cho Self-review.
5. Client: sửa phần cần cho API thật (401 → sign-in kèm thông báo, hiện lý do của server). Chỉ sửa trong phạm vi màn của mình; phần chung do Minh.

**Cổng ra G4:** bảng ở Phụ lục A, phần PA4, đánh dấu đủ.

### G5 — Hồ sơ và diễn tập (06/12)

| Việc | Người làm | Cách làm |
|---|---|---|
| `BACKEND.md` 9 mục | Minh khung; Anh, Sơn điền dòng R/S của mình ở mục *Rules and checks* | Mỗi dòng: file thực thi, tên test, request minh chứng dạng `http` hoặc `curl` |
| `brief.md` PA4 | Mỗi người dán prompt thật vào `brief/pa4/brief-<MSSV>.md`; Minh gộp | Dán nguyên văn theo thứ tự, không tóm tắt |
| `AI-LOG.md` thêm `## PA4` | Mỗi người viết `ai-log/pa4/AI-LOG-<MSSV>.md` trong lúc làm; Minh gộp | Không sửa entry PA2/PA3 đã nộp; đính chính thì thêm dòng mới có ngày |
| `HARNESS.md` 7 mục | Minh khung; mỗi người góp sự cố và human gate của mình | Mục 8 bên dưới |
| Báo cáo tự chấm PA4, PA5 | Cả nhóm chấm cùng nhau | Mỗi tiêu chí một dòng chứng cứ (file, test, commit, run). Chấm thật, lệch quá ±10 bị trừ |
| Diễn tập bản sạch offline | Minh, một người khác xem | Phụ lục A |

### G6 — Đóng gói và nộp (07/12)

1. Đóng gói theo mục 3. Mở thử từng zip ở thư mục khác: có `.git`, có `client/dist/`, không `node_modules/`, không `.env`, không thư mục upload.
2. Kiểm tra tên zip khớp tổng điểm trong báo cáo.
3. Nộp từ tài khoản `@student.hcmus.edu.vn`, trước hạn nội bộ (đề xuất 18:00). Trễ dưới 2 giờ đã bị trừ 20%.

## 6. Việc của từng người

Mã task: `A-` Anh, `S-` Sơn, `M-` Minh. Mỗi task thành một issue sau họp. Mọi task đều làm theo vòng ở mục 7.

### 6.1. Phạm Nhựt Anh — 02 campaigns, 03 interview setup, R1

| Mã | Việc | Cách làm | Xong khi |
|---|---|---|---|
| A-0 | Gửi cột dữ liệu cho schema | Từ `02`, `03`: campaign (tiêu đề, mô tả, ngày mở/đóng, trạng thái), position (tên, quota), slots, phòng đã chọn, interviewer theo vị trí. Gửi trong họp. | Minh đưa vào `schema.sql` |
| A-1 | Cập nhật contract `02`, `03` | Mục G2 bước 5. Chốt nguồn chuẩn của windows/phòng sau khi C4 sửa (câu hỏi #56). | Mỗi file chạy một mình từ seed mới trên mock; `## Changes` đủ |
| A-2 | Test R1 (đỏ) | `server/test/r1-campaign-publish.test.js`: `R1 publish with a missing title returns 400 and the campaign stays draft`, `R1 closing date before opening date returns 400`, `R1 position with no quota returns 400`. Mỗi test gửi thêm một publish hợp lệ phải thành công. | Commit riêng, chạy thấy đỏ vì chưa có luật |
| A-3 | Route 02 | `src/routes/campaigns.js` + `src/data/campaigns.js`: public GET, draft, preview, publish, close. Kiểm tra từng trường trước khi dùng; trường lạ bỏ qua hoặc từ chối theo contract. | A-2 xanh; ví dụ `02` pass |
| A-4 | Route 03 | `src/routes/interviewSetup.js`: GET/PUT setup, interviewers, rooms. Chỉ nhận phòng/interviewer có thật và đúng vị trí. | Ví dụ `03` pass |
| A-5 | R7 phần campaign | Gọi `assertNotConfirmed` trong PUT draft và PUT setup. Test R7 của Minh phải phủ hai route này. | Test R7 của Minh xanh |
| A-6 | S1 cho 02/03 | Nếu có tham số tìm/lọc/sort: so với danh sách cho phép, truy vấn có tham số. Thêm test `S1 …` cho tham số đó. | Không `500` với chuỗi `' OR '1'='1` |
| A-7 | Client C1/C3/C4 trên API thật | Lý do 400 hiện đúng ô; đi C1/C3/C4 trên `dist`. | Đi được ở 360/768/1280 |
| A-8 | Cross-check X1 (phần Sơn) | Gửi tay request R2–R4, S4, S5 | Kết quả ghi trên issue |
| A-9 | PA5 | Viết `ai-log/pa4/AI-LOG-24127014.md` sau mỗi phiên; tìm sự cố thật của mình ở PA2/PA3/PA4; dòng R1 trong `BACKEND.md`. | Có ít nhất một sự cố đủ 4 phần, hoặc ghi rõ không có |

### 6.2. Nguyễn Trường Sơn — 04 applications, 06 assessments, R2–R4, R8 (assessment), S4, S5

| Mã | Việc | Cách làm | Xong khi |
|---|---|---|---|
| S-0 | Gửi cột dữ liệu cho schema | Application (applicant, position, statement, availability, trạng thái, đường dẫn CV, private note), assessment (interview, điểm/nhận xét). Gửi trong họp. | Minh đưa vào `schema.sql` |
| S-1 | Cập nhật contract `04`, `06` | ID tăng một vì `studentB`; ví dụ upload bằng `curl` với `{{file:cv.pdf:200KB}}`; ví dụ 413/400. Viết nội dung private note của A01 vào `BACKEND.md`. Chốt ID interview chuẩn với Minh. | Mỗi file chạy một mình từ seed mới; `## Changes` đủ |
| S-2 | Test R2 (đỏ) | `R2 a CV that is not a PDF is refused and nothing is stored`, `R2 a CV over 5 MB …`, `R2 a statement over 300 words …`, `R2 availability outside the club slots …`, `R2 applying to a closed campaign …`. "Nothing is stored": đọc lại danh sách đơn, số lượng không đổi. | Đỏ vì đúng lý do |
| S-3 | Test R3, R4 (đỏ) | `R3 second application for the same position returns 409` (body có ID A01), `R3 another position in the same campaign is allowed`; `R4 shortlisting A01 leaves A02 unchanged`, `R4 the internal note stays on A01`. | Đỏ vì đúng lý do |
| S-4 | Route 04 | `src/routes/applications.js` + `src/data/applications.js`. Upload: Multer `memoryStorage`, giới hạn 5 MB, kiểm `%PDF-`, tên `randomUUID()`, ghi `UPLOAD_DIR`. Sort/filter theo danh sách cho phép. Đơn trả cho applicant/interviewer **không có** private note. | S-2, S-3 xanh; ví dụ `04` pass |
| S-5 | Test S4 (đỏ) rồi code | Theo bảng S4 của rubric: `studentB` đọc A01/CV A01/list; `int-comms` đọc A01, CV A01, nộp assessment A01; `studentA` shortlist, sửa lịch, confirm, ghi kết quả; không token mở CV. Quét mọi GET của `studentA`, `int-content`, `int-comms` trước/sau Confirm và sau assessment, không chuỗi note nào xuất hiện. | Mọi ca 403/404 (401 khi không token), dữ liệu không đổi |
| S-6 | Test S5 (đỏ) rồi code | `S5 a PDF of 5 MB plus one byte is refused`, `S5 an HTML file named cv.pdf is refused`, `S5 a real PDF named ../../index.js is stored under a server name`. Kiểm tra file không nằm ngoài `UPLOAD_DIR`; GET CV trả `application/pdf`. | Xanh |
| S-7 | S1 cho tìm/lọc/sort của `GET /api/applications` | Test `S1 a search of ' OR '1'='1 returns no extra applications`, sort lạ → 400. | Xanh |
| S-8 | Test R8 phần assessment rồi route 06 | `R8 only the assigned interviewer submits an assessment`, `R8 an assessment is accepted once`, `R8 no assessment before the schedule is confirmed`. Cần Confirm của Minh (bảng điểm giao G3). | Xanh; ví dụ `06` pass |
| S-9 | Client C5/C6/C7/C10 trên API thật | Lỗi upload hiện đúng ô; mở CV bằng route có quyền. | Đi được ở 360/768/1280 |
| S-10 | Cross-check X2 (phần Minh) | Gửi tay R5–R7, S1–S3 | Kết quả ghi trên issue |
| S-11 | PA5 | Như A-9, với file của Sơn. | Như A-9 |

### 6.3. Nguyễn Tiến Minh — nền chung, 01 auth, 05 schedule, 07 results, R5–R7, R8 (results), S1–S3, harness

| Mã | Việc | Cách làm | Xong khi |
|---|---|---|---|
| M-0 | CI cho gate đã có (G0) | Mục G0 | Run trên GitHub Actions, trước 30/11 |
| M-1 | Khung server, schema, seed, helper test | Mục G2 bước 1–3 | Cổng ra G2 |
| M-2 | Formatter + CI server | Mục G2 bước 4 | CI chạy `format:check`, `lint`, `test` cho cả hai thư mục |
| M-3 | Test auth (đỏ) rồi code 01 | Tiêu chí 5: `401` với không token, secret khác, `alg: none`, hết hạn, payload sửa; sai mật khẩu và email lạ cùng câu trả lời; `role` trong body bị bỏ qua. `S1 sign-in with ' OR '1'='1 fails`. `S2 the server refuses to start without JWT_SECRET` (chạy `node src/server.js` không có biến, chờ exit code ≠ 0). `S3 an unknown origin gets no CORS header`. | Xanh |
| M-4 | Test R5, R6 (đỏ) rồi code generate/patch 05 | `R5 only shortlisted applications are scheduled`, `R5 an interviewer from another position is never assigned`, `R5 one room never holds two interviews at once`, `R5 a student never has two overlapping interviews`, `R5 an application that cannot be placed is Unassigned with a reason`; `R6 moving A01 and A02 to 09:00–09:20 makes both Conflict naming each other`, `R6 one interviewer twice at once is a Conflict`, `R6 one room twice at once is a Conflict`. | Xanh; ví dụ `05` pass |
| M-5 | Test R7 (đỏ) rồi code confirm + khoá | `R7 confirm is refused with 409 naming the applications while …` (còn mở đơn, còn Pending Review, Shortlisted thiếu dòng, còn Conflict). Sau Confirm: sửa campaign, setup, đơn, lịch → 409. Viết `assertNotConfirmed` và đưa Anh, Sơn gọi. Confirm chạy trong transaction. | Xanh |
| M-6 | Test R8 phần kết quả rồi code 07 | `R8 the executive records Pass or Fail per application`, `R8 the applicant sees only their own result and notification after publish`. Publish trong transaction. | Xanh; ví dụ `07` pass |
| M-7 | Client phần chung | API helper: `401` → xoá token, về sign-in kèm thông báo; C2/C8/C9/C11 hiện lý do của server. Build lại `dist`. | Đi được C1–C11 |
| M-8 | Tích hợp G4 | Mục G4 bước 1–3 | Cổng ra G4 |
| M-9 | Cross-check X3 (phần Anh) | Gửi tay R1, R7 phần campaign | Kết quả ghi trên issue |
| M-10 | Hồ sơ và nộp | G5, G6, mục 8 | Hai zip đã kiểm tra |

### 6.4. Ai chịu từng mã R/S

| Mã | Luật | Owner test + code | Người cross-check |
|---|---|---|---|
| R1 | Publish chỉ khi đủ | Anh | Minh |
| R2 | Đơn được kiểm tra trước khi lưu | Sơn | Anh |
| R3 | Một đơn mỗi vị trí | Sơn | Anh |
| R4 | Quyết định chỉ đổi một đơn | Sơn | Anh |
| R5 | Lịch nháp theo brief | Minh | Sơn |
| R6 | Sửa nào cũng kiểm tra lại | Minh | Sơn |
| R7 | Điều kiện Confirm và khoá | Minh (test + helper); Anh, Sơn gọi helper ở route của mình | Sơn |
| R8 | Assessment và kết quả | Sơn (assessment), Minh (kết quả) | Anh / Sơn |
| S1 | Truy vấn ghép chuỗi | Minh (sign-in), Sơn (lọc/sort 04), Anh (nếu 02/03 có tham số) | chéo |
| S2 | Secret trong code | Minh | Sơn |
| S3 | CORS mở | Minh | Sơn |
| S4 | Thiếu kiểm tra chủ sở hữu | Sơn (test ma trận); mỗi owner tự kiểm route mình | Anh |
| S5 | Upload không giới hạn | Sơn | Anh |

## 7. Một vòng làm việc với assistant (dùng cho mọi task ở G3)

Đây là cách để vừa đủ điểm Tests và Commit history của PA4, vừa có sự cố thật cho PA5.

1. `git switch main && git pull`, tạo nhánh `<scope>/<issue>-<mô tả>` (ví dụ `server/70-r3-one-application`).
2. **Viết test.** Tự viết hoặc nhờ assistant viết **chỉ** file test. Đọc từng assertion: nó kiểm đúng luật trong rubric chưa? Có request hợp lệ phải thành công trong cùng test chưa?
3. Chạy `npm test`. Test phải **đỏ**, và đọc thông báo lỗi để chắc nó đỏ vì luật chưa có, không vì lỗi cú pháp hay thiếu route.
4. **Commit test:** `test(server): R3 second application for the same position returns 409`.
5. **Nhờ assistant viết code.** Prompt có: file contract, mã rule, file test, câu "Do not change any file in `server/test/`, `docs/api/` or the seed. If the test looks wrong, stop and tell me." Dán prompt vào `brief/pa4/brief-<MSSV>.md`.
6. Chạy `npm test`, sau đó **luôn** chạy `git diff -- server/test docs/api server/db`. Có thay đổi không được yêu cầu thì từ chối (`git checkout -- <file>`) và ghi vào Rejected.
7. Chạy `npm run lint` và `npm run format:check`. Gửi tay một request bằng `curl` để thấy câu trả lời thật.
8. **Commit code:** `feat(server): enforce R3 one application per position`.
9. Ngay sau đó viết entry AI log (Phụ lục B). Assistant sai mà test/gate bắt được thì ghi đủ: sai gì, test nào bắt, đã bảo gì, commit sửa. Đó là sự cố cho Self-review.
10. Push, mở PR (`Closes #<issue>`, ghi kiểm tra đã chạy), reviewer đọc `server/test` trước.

Luật đổi thật (không phải sửa cho pass)? Sửa contract trước kèm `## Changes`, rồi sửa test trong commit riêng, rồi ghi entry AI log nói rõ luật đổi vì sao.

## 8. Harness cho PA5: làm gì và khi nào

### 8.1. Ba gate và CI

| Gate | Công cụ | Lệnh (từ thư mục đó) | Chạy ở đâu |
|---|---|---|---|
| Formatter | `prettier` (thêm ở G1/G2) | `npm run format:check` (`prettier --check .`) | Local, CI |
| Linter | `oxlint` (client đã có; thêm cho server) | `npm run lint` | Local, CI |
| Test | `node:test` | `npm test` trong `server/` | Local, CI có `postgres:17` |
| Build (thêm) | Vite | `npm run build` trong `client/` | Local, CI |

`prettier` và `oxlint` cho server là dependency mới, cần nhóm đồng ý và ghi lý do (`FRONTEND.md` → *Libraries*, `BACKEND.md`). CI phải chạy **đúng các lệnh này**, không lệnh khác. Không bao giờ thêm `continue-on-error`, `|| true`, `.skip`, `eslint-disable` hay tắt rule để lấy xanh; nếu buộc phải nới thì lý do ghi trong commit message và `HARNESS.md`.

Mỗi gate cần **một run hoặc commit nó từng đỏ thật**. Run đỏ tự nhiên đến từ: commit test đỏ trước code (đẩy lên nhánh là CI đỏ), lần đầu bật `format:check`, lỗi lint assistant để lại. Ghi link run ngay khi thấy, đừng đợi tới G5.

### 8.2. Rules file timeline

- Lấy danh sách: `git log --follow --format='%h %ad %s' --date=short -- CLAUDE.md` (và `AGENTS.md`).
- Mỗi dòng: ngày, commit, dòng thêm/sửa/xoá, vì sao (sự cố mục 5 của `HARNESS.md`, entry AI log, hay quyết định nhóm).
- Cần ít nhất **hai dòng** có nguồn là sự cố hoặc entry AI log. Từ giờ, mỗi khi thêm dòng vì sự cố, message commit nêu sự cố đó.
- PA4 phải thêm phần server vào `CLAUDE.md`: stack, lệnh (`npm ci --ignore-scripts`, `npm run seed`, `npm start`, `npm test`), never list server (never commit `.env`; never `cors()` without options; never build a query from strings; never edit, skip or loosen a test to make it pass; never change the schema outside `schema.sql`; never put a real student's CV or data in a prompt or the seed).

### 8.3. Self-review: tìm sự cố thật

- Mỗi người rà Changed/Rejected trong `ai-log/pa2/`, `ai-log/pa3/` của mình và comment review PR. Chỉ chọn sự cố có: commit chứa lỗi (hoặc diff bị từ chối), check bắt được, commit sửa.
- Ứng viên đã biết: đổi vai sau sign-out ở PR #55 (cần xác nhận commit và check).
- Cần ít nhất 3, từ ít nhất 2 mốc, một do gate tự động. Ở PA4 các test R/S đỏ trước code sẽ bắt lỗi assistant một cách tự nhiên; ghi ngay khi xảy ra.

### 8.4. Human gates của ClubFlow (đề xuất, chốt trong họp)

| Bước không hoàn tác bằng một lệnh | Ai làm | Ghi ở đâu |
|---|---|---|
| Reset/seed lại DB, đổi `schema.sql` | Minh (owner schema) | Commit author; never list |
| Merge vào `main` | Người mở PR sau khi được approve | PR trên GitHub; quy tắc "không push thẳng main" trong `CLAUDE.md` |
| Approve & Confirm lịch khi demo | Người demo vai Executive | Kịch bản demo PA6 |
| Publish kết quả cho ứng viên khi demo | Người demo vai Executive | Kịch bản demo PA6 |
| Upload CV | Chỉ file PDF tự tạo, không CV thật | Never list; seed |
| Tag `final`, đóng gói, nộp zip | Minh | Tag author; Classroom |

Cũng cần ít nhất **một việc nhóm không giao cho assistant** và vì sao, có entry `Tool: none` hoặc Rejected khớp. Đề xuất: mỗi người tự viết assertion của ít nhất một test R/S (vì đó là nơi assistant hay nới để pass) và ghi `Tool: none`. Chỉ ghi nếu thật sự làm vậy.

### 8.5. `HARNESS.md` 7 mục

1. Team: tên, MSSV, phần đã làm. 2. The gates: mỗi gate một dòng (kiểm gì, công cụ, lệnh, chạy ở đâu, commit thêm, run đỏ). 3. How to run them: từ bản sạch, `npm ci`, DB, biến env, lệnh gate, link trang Actions. 4. Rules file timeline. 5. Self-review (≥3 sự cố). 6. Human gates. 7. What we would change: một đoạn, gate sẽ dựng đầu tiên ở dự án sau và vì sao.

Minh tạo khung `HARNESS.md` sớm (G2) và mọi người thêm sự cố khi chúng xảy ra, mỗi lần một commit `docs(harness): …`.

## 9. Mỗi người mang gì tới họp

Trả lời ngay trên issue của mình bốn mục: **(1)** route/rule của mình và phụ thuộc, **(2)** ca test đề xuất kèm trạng thái cần tạo, **(3)** bằng chứng PA5 đã có hoặc ghi rõ thiếu, **(4)** câu hỏi cần nhóm chốt. Không đưa CV thật, secret hay chuỗi kết nối thật vào issue/log. Không viết backend, schema, rubric hay checker trong prep.

| Người | PA#4 | PA#5 |
|---|---|---|
| Anh [#58](https://github.com/NguyenTienMinh2510/clubflow/issues/58) | Danh sách route `02`/`03`; cột dữ liệu (A-0); tên và nội dung ba test R1 (A-2); đề xuất nguồn chuẩn windows/phòng sau C4; trạng thái seed mà `02`/`03` cần | Danh sách sự cố thật của Anh ở PA2/PA3 (commit lỗi, check bắt, commit sửa); ý kiến về lệnh formatter/lint cho client |
| Sơn [#59](https://github.com/NguyenTienMinh2510/clubflow/issues/59) | Danh sách route `04`/`06`; cột dữ liệu (S-0); tên test R2–R4, S4, S5, R8 assessment; ID đơn sau khi thêm `studentB`; nội dung private note A01; ID interview chuẩn cần từ 05 | Như Anh, với phần của Sơn; bằng chứng test/gate đã chạy ở PA3 nếu có |
| Minh [#60](https://github.com/NguyenTienMinh2510/clubflow/issues/60) | Đề xuất schema, seed, khung server, helper test; tên test R5–R7, R8 kết quả, S1–S3, auth; cách chạy offline | Link run CI đầu tiên (G0); danh sách commit `CLAUDE.md`; khung `HARNESS.md`; danh sách bằng chứng còn thiếu |

## 10. Buổi họp

### Agenda đề xuất (40 phút)

1. **5 phút — Chốt đầu vào từ PA3:** contract 01–07 trên `main`, các điểm C3/C4 và lịch/assessment chưa khớp, CI G0 đã chạy chưa.
2. **10 phút — Chốt nền PA4:** stack (mục 4, G2), trạng thái seed (chiến dịch đang mở? A01/A02 và đơn `studentB` ở trạng thái nào? file 05/07 tự tạo phần còn lại qua API), `APP_TODAY`, cột dữ liệu từ A-0, S-0.
3. **10 phút — Chốt việc:** đọc mục 6.4 từng mã, xác nhận owner; chốt bảng điểm giao G3 và giờ; nhắc vòng mục 7 (test đỏ commit trước code).
4. **10 phút — Chốt PA5:** gate và lệnh (8.1), ai giữ CI, human gates (8.4), việc không giao cho assistant, cách gộp AI log, người viết `HARNESS.md`.
5. **5 phút — Chốt ngày và đóng gói:** các cổng G2–G6, hạn nộp nội bộ, cách làm hai zip (mục 3).

### Biên bản (điền trong họp)

| Quyết định | Kết luận | Người làm / hạn |
|---|---|---|
| Stack: DB, thư viện, test runner, formatter | Chốt theo đề xuất: PostgreSQL 17 qua `pg`; `express`, `jsonwebtoken`, `multer`, `bcryptjs`; `node:test` chạy tuần tự; `prettier` + `oxlint` (mục 4, G2, 8.1) | Minh, M-1 #115, M-2 #116 · 02/12 |
| Trạng thái seed, `APP_TODAY`, demo accounts gồm `studentB` | Chốt theo đề xuất: seed theo G2 bước 2, chiến dịch đang mở; `APP_TODAY` nằm trong `.env.example`; thêm `studentB` có một đơn; mỗi file contract tự đứng từ seed mới | Minh, M-1 #115 · 02/12 |
| Owner schema và cột từ A-0/S-0 | Chốt theo đề xuất: Minh giữ `schema.sql` và seed; Anh gửi A-0 (#93), Sơn gửi S-0 (#103) | Anh, Sơn · 01–02/12; Minh · 02/12 |
| Owner R1–R8/S1–S5, reviewer, cross-check (mục 6.4) | Chốt theo đề xuất: bảng mục 6.4; reviewer PR theo `CLAUDE.md` → *Git* | Theo issue #93–#125 |
| Điểm giao G3 và giờ | Chốt theo đề xuất: helper test M-1 xong trước để Anh, Sơn viết test đỏ; mọi task G3 theo vòng mục 7 | Cả nhóm · 02–04/12 |
| Gate, lệnh, CI và bằng chứng PA5 đã có/thiếu | Chốt theo đề xuất: bảng mục 8.1; CI client chạy từ 01/12 (#89); thêm `format:check` và job server ở M-2 | Minh, M-2 #116 · 02/12 |
| Human gates và việc không giao assistant | Chốt theo đề xuất: bảng mục 8.4; mỗi người tự viết assertion của ít nhất một test R/S và ghi `Tool: none` nếu thật sự làm | Cả nhóm: A-9 #102, S-11 #114, M-11 #125 |
| Ngày các cổng G2–G6, hạn nộp nội bộ, cách làm hai zip | Chốt theo đề xuất: bảng mục 5 (G6 nộp trước 18:00 ngày 07/12); hai zip theo mục 3 (tag `pa4`, rồi tag `final`) | Minh, M-10 #124 · 07/12 |

Sau họp Minh tạo issue triển khai theo mã ở mục 6 (assignee, milestone, hạn, phụ thuộc, reviewer, tiêu chí xong). Không dùng issue prep để đánh dấu xong phần triển khai.

## Phụ lục A — Tự kiểm tra như thầy chấm

### PA4 (G4–G5)

- [ ] Thư mục mới: `git clone`, `cd server`, `npm ci --ignore-scripts` khi còn mạng, sau đó **tắt mạng**.
- [ ] `cp .env.example .env`, chỉ đổi `DATABASE_URL` và `JWT_SECRET` dài ngẫu nhiên. DB rỗng: `npm test` xanh trong 5 phút.
- [ ] DB mới: `npm run seed` hai lần, trạng thái giống nhau. `npm start` trả lời trong 30 giây.
- [ ] Với từng file `01`…`07`: dừng, seed, start, `node tools/contract-check.mjs --base http://localhost:3001 --only <file>.md`. Không FAIL.
- [ ] Từng check trong `BACKEND.md` từ seed mới.
- [ ] Start không có `JWT_SECRET`: server dừng kèm thông báo.
- [ ] `git log --all -p | grep -iE "JWT_SECRET=|postgres://[^ ]*:[^ ]*@"` không ra secret thật. Request có `Origin: http://attacker.example` không có header CORS.
- [ ] `npx vite preview`, đi C1–C11 bằng demo accounts, restart không seed, dữ liệu còn. Restart với `JWT_SECRET` khác: về sign-in kèm thông báo.
- [ ] Với mỗi mã R/S: `git log --diff-filter=A -- server/test/<file>` cho thấy commit test, checkout commit đó, test đỏ.
- [ ] `grep -rnE "\.(skip|only)\(|todo" server/test` không ra gì.

### PA5 (G5)

- [ ] Clone mới, `git checkout final`, làm theo *How to run them*, dán output mọi lệnh gate vào `checks/gates-final.txt`.
- [ ] Ảnh trang Actions đủ dài: run từ PA3 và PA4, có run đỏ rồi xanh → `checks/ci-runs.png`.
- [ ] Mở từng commit `HARNESS.md` nêu, đúng nội dung đã kể.
- [ ] `AI-LOG.md` so với bản đã nộp ở PA2, PA3, PA4: entry cũ không đổi chữ nào.
- [ ] `.env.example` chỉ có giá trị mẫu.

## Phụ lục B — Mẫu entry AI-LOG cho PA#4 (tiếng Anh)

```markdown
#### P4-24127233-03 · R3 one application per position
- **Date:** 2026-12-03
- **Tool:** Claude Code (model name)
- **Asked for:** implement R3 in `POST /api/applications` so that `server/test/r3-one-application-per-position.test.js` passes; prompt 3 in `brief/pa4/brief-24127233.md`.
- **Kept:** the unique constraint on (applicant_id, position_id) and the 409 answer with the existing application id.
- **Changed:** the assistant mapped every database error to 409; narrowed it to the unique-violation code 23505 so other errors still reach the error handler.
- **Rejected:** it edited the test to expect any 4xx; reverted after `git diff -- server/test` showed the change.
- **Checks:** `npm test` (R3 tests green), `git diff -- server/test docs/api server/db` empty, manual `curl` second Content application → 409 with A01.
- **Commit:** test `abc1234`, code `def5678`.
```

Ví dụ trên chỉ minh hoạ hình dạng; chỉ ghi điều đã xảy ra thật.

## Phụ lục C — Mẫu prompt cho một rule (dán nguyên văn vào brief)

```text
Context: ClubFlow Express server in server/. Contract: docs/api/04-applications.md. Rules file: CLAUDE.md.
Task: make server/test/r3-one-application-per-position.test.js pass. Rule R3: Student A applying for Content
again gets 409 with the id of A01; applying for another position of the same campaign is allowed.
Constraints: PostgreSQL through src/db.js with parameterised queries only; errors through src/errors.js in the
error shape of docs/api/README.md; no new package; nothing with an install script.
Do not change any file in server/test/, docs/api/ or server/db/. If a test or the contract looks wrong, stop and tell me.
Done when: npm test, npm run lint and npm run format:check pass in server/.
```
