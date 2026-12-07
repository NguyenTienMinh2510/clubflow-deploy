# PA#6 — Chuẩn bị demo và vấn đáp

Buổi: thứ Ba 08/12/2026, 13:30–17:10, phòng TTTH 32. Rubric: `PA6-rubric-final-demo-and-oral.pdf` (Classroom).
Điểm mỗi người = **build 40** (chung cả nhóm) + **giải thích 60** (riêng từng người).

## 0. Ba điều quyết định điểm

1. **Laptop demo ở đúng tag `final` (`fdc14b4`).** Giám khảo chạy `git log -1 --format=%H` và `git status`. Trước khi lên: `git checkout final`, `git status` sạch. Đừng merge thêm gì vào máy demo (kể cả file này) rồi để HEAD lệch.
2. **Hai đơn của ví dụ phải tạo ngay trong buổi demo.** Seed đã có A01/A02 của `studentA`, nên demo dùng `studentB` nộp hai đơn mới (A14 Content, A15 Communications), giống video.
3. **Lúc vấn đáp, assistant phải tắt.** Được dùng editor, terminal, `git show`, `git blame`, DevTools, chạy test. Nói "em chưa biết, em tra" rồi tra bằng công cụ thì được điểm; đoán bừa thì không.

## 1. Lịch slot (khoảng 20 phút)

| Phần | Thời gian | Ai |
|---|---|---|
| Kiểm tra commit | 30 s | Giám khảo |
| Slides | ≤ 1 phút | Minh |
| Main flow + tính năng còn lại | 7 phút | Cả nhóm, mỗi người nói phần mình (mục 3) |
| Build checks | 2 phút | Cả nhóm: reload, 2 rule server, 1 kiểm tra vai/chủ sở hữu |
| Vấn đáp | ~3 phút mỗi người | Từng người một, bạn không được nhắc |

## 2. Trước giờ lên (checklist chung)

| Việc | Ai | Lệnh hoặc cách kiểm |
|---|---|---|
| Laptop demo: Minh. Laptop dự phòng: Sơn, cùng tag `final` | Minh, Sơn | `git fetch --tags && git checkout final && git status` |
| PostgreSQL 17 chạy trên máy, không phụ thuộc mạng phòng | Minh, Sơn | `cd server && npm run seed && npm start` |
| Front end đã build | Minh, Sơn | `cd client && npm run build && npx vite preview` |
| 3 cửa sổ trình duyệt, mỗi vai một cửa sổ (profile riêng hoặc ẩn danh), đã đăng nhập sẵn | Minh | exec, studentB, int-content |
| DevTools mở tab Network ở cửa sổ Executive | Minh | |
| File `cv.pdf` hợp lệ, một file không phải PDF, một PDF > 5 MB để thử lỗi | Sơn | để trên Desktop |
| Sạc, adapter HDMI, thẻ sinh viên | cả 3 | |
| Tập demo một lần từ máy tắt hẳn, bấm giờ ≤ 7 phút | cả 3 | tối 07/12 hoặc sáng 08/12 |
| Video dự phòng mở sẵn: `nop-PA6/…_main-flow.mp4` | Minh | |

Tài khoản (đều ở `BACKEND.md` §3): `exec@clubflow.test / exec-demo`, `studentb@clubflow.test / studentb-demo`, `int-content@clubflow.test / int-content-demo`.

## 3. Kịch bản main flow (7 phút) và ai nói

Người cầm chuột: Minh. Ai sở hữu bước nào thì nói bước đó.

| # | Bước | Vai / cửa sổ | Người nói | F |
|---|---|---|---|---|
| 1 | Sign in, mỗi vai về home riêng; mở URL của vai khác bị chặn | cả 3 | Minh | F2 |
| 2 | Campaign editor: Publish khi thiếu tên → lỗi từng ô; Preview; Publish | Executive | Anh | F3 |
| 3 | Interview setup: interviewer theo vị trí, khung giờ, phòng, slot 20 phút, Save | Executive | Anh | F4 |
| 4 | Trang chiến dịch công khai; Apply → chuyển sang sign-in rồi quay lại form | Visitor → studentB | Anh | F1 |
| 5 | Nộp Content (PDF, statement, ≥ 3 khung giờ) → A14; nộp Communications → A15; nộp lại Content → "You already applied…" | studentB | Sơn | F5 |
| 6 | My applications: 2 dòng, trạng thái Submitted | studentB | Sơn | F6 |
| 7 | Review: thống kê, search, filter, sort, CSV; drawer CV + statement cạnh list; note; Shortlist A14, A15; reload giữ nguyên | Executive | Sơn | F7, B2 |
| 8 | Close Applications (quyết định Q-03 của product owner) | Executive | Anh | F3 |
| 9 | Generate Draft; Edit A14 trùng giờ A15 → Conflict ghi rõ "same applicant"; Confirm bị từ chối; Resolve, Save | Executive | Minh | F8 |
| 10 | Approve & Confirm; lịch và chiến dịch read-only | Executive | Minh | F9 |
| 11 | studentB thấy giờ, phòng phỏng vấn | studentB | Sơn | F6 |
| 12 | Interviewer: chỉ thấy phỏng vấn của mình, Load CV, gửi một assessment | int-content | Sơn | F10 |
| 13 | Results: Pass/Fail từng đơn, Publish Results | Executive | Minh | F11 |
| 14 | studentB: notification trong app + kết quả trên từng đơn | studentB | Minh | F11 |

Tính năng flow không cho thấy mà giám khảo có thể hỏi thêm: pagination ở C7, Unassigned kèm lý do ở C8 (+ Assign Slot), export lịch, sign out rồi mở route bảo vệ.

## 4. Build checks: chuẩn bị sẵn từng ca lỗi (B3, B4)

Giám khảo chọn 2 rule server và 1 kiểm tra vai. Mỗi ca: thao tác, câu báo lỗi trên màn, **reload thấy dữ liệu không đổi**, và người đó chỉ được dòng code từ chối.

| Ca lỗi (rule) | Người trả lời | Dòng code từ chối | Test |
|---|---|---|---|
| Publish thiếu trường / ngày sai (R1) | Anh | `server/src/campaign-validation.js` `validateCampaign` (~l.111), gọi từ `server/src/data/campaigns.js` `writeCampaign` (~l.168) | `r1-campaign-publish.test.js` |
| CV không phải PDF, > 5 MB, statement > 300 từ, khung giờ lạ, chiến dịch đã đóng (R2, S5) | Sơn | `server/src/routes/applications.js:25` (multer `fileSize`); `server/src/data/applications.js:296` (`%PDF-`) | `r2-application-validation.test.js`, `s5-applications-upload.test.js` |
| Nộp lại cùng vị trí (R3) | Sơn | `server/src/data/applications.js:303` → 409 | `r3-r4-application-independence.test.js` |
| Shortlist A14 không đổi A15 (R4) | Sơn | `changeApplication` `server/src/data/applications.js:209` | `r3-r4-…test.js` |
| Conflict, nhất là cùng ứng viên (R5, R6) | Minh | `server/src/schedule.js:92` `markConflicts` (dòng so `applicant(other) === applicant(row)`) | `schedule.test.js` "R5 a student never has two overlapping interviews", "R6 moving A01 and A02 … Conflict" |
| Confirm khi còn Unassigned/Conflict (R7) | Minh | `server/src/schedule.js:130` `confirmProblems` | `confirm.test.js` |
| Sửa lịch, chiến dịch, setup, đơn sau Confirm (R7) | Minh (helper), Anh (campaign/setup), Sơn (đơn) | `server/src/data/schedule.js:132` `assertNotConfirmed` → 409 "The schedule is confirmed and read-only." | `r7-campaign-setup-lock.test.js`, `confirm.test.js` |
| Assessment: chỉ interviewer được giao, một lần, sau Confirm (R8) | Sơn | `server/src/data/assessments.js` `authorize` (~l.84), `createAssessment` (~l.184) | `r8-assessments.test.js` |
| Pass/Fail và Publish (R8 kết quả) | Minh | `server/src/routes/results.js` | `results.test.js` |
| Interviewer mở CV không được giao (S4) | Sơn | `server/src/data/applications.js:422` `applicationCv` | `s4-applications-assessments.test.js` |
| Applicant tìm note sàng lọc (S4) | Sơn | `detail(a, executive)` `server/src/data/applications.js:87`: note chỉ khi `executive` | `s4-…test.js` "no private note…" |
| Vai khác gọi endpoint (B4) | Minh | `server/src/middleware/auth.js:25` `requireRole`; mỗi router khai vai, ví dụ `routes/schedule.js:22` | `s4-…test.js` "studentA cannot screen…" |

Thử bằng `curl` cho B4 (để sẵn trong terminal, token lấy từ DevTools → Application/Network):

```sh
curl -i http://localhost:3001/api/applications/statistics -H "Authorization: Bearer <token của studentB>"   # 403
curl -i http://localhost:3001/api/applications/A01/cv -H "Authorization: Bearer <token của int-events>"       # 403
```

**B5 (beyond the brief), 4 điểm:** slide 1 ghi `GET /api/auth/me` (`docs/api/01-auth.md` l.85): sau reload client hỏi lại server người đang đăng nhập; token thiếu hoặc lạ → 401 và về sign-in. Rủi ro: giám khảo có thể coi đây là một phần F2. Minh chuẩn bị câu trả lời vì sao nó vượt brief (brief chỉ yêu cầu đăng nhập; kiểm tra phiên khi reload là nhóm thêm), và chỉ được chỗ gọi: `client/src/App.jsx:230` (`RoleHome` gọi `useApi('/api/auth/me')`) và `client/src/pages/ApplicationSubmit.jsx:41` (điền sẵn thông tin sinh viên).

## 5. Phần vấn đáp: mỗi người

Rubric nói rõ: hỏi từ `git log --author`, một dòng bất kỳ trên main flow (kể cả code của bạn hoặc của AI), một entry trong `AI-LOG.md`/`HARNESS.md`, hoặc thứ demo vừa cho thấy. Commit dưới tên người khác là câu hỏi của người đó.

Mỗi người tự làm 4 việc này, ghi câu trả lời ngắn vào giấy hoặc note riêng (không mang assistant vào):

1. `git log final --author="<tên>" --no-merges --oneline | head -40`: chọn 8–10 commit quan trọng nhất, với mỗi cái trả lời được *đổi gì, vì sao, kiểm tra bằng gì, revert thì vỡ gì*.
2. Đi hết phần code mình sở hữu (bảng dưới), tự giải thích từng hàm bằng lời của mình.
3. Đọc entry AI-LOG của mình và các incident trong `HARNESS.md` liên quan: AI sai ở đâu, check nào bắt được, sửa ở commit nào.
4. Đọc qua phần của hai bạn kia đủ để trả lời câu hỏi kiểu "dòng này làm gì" trên main flow.

### 5.1 Phạm Nhựt Anh (24127014) — C1, C3, C4; route 02, 03; R1; R7 phần campaign/setup

**Phải nắm nghiệp vụ:** một chiến dịch `sab-2026`; draft → preview → publish; ngày mở/đóng và thứ tự mốc thời gian; vị trí có quota, mô tả, yêu cầu; Close Applications sớm (Q-03); interview setup: interviewer gán theo vị trí, khung giờ rảnh không chồng nhau, phòng, độ dài slot 15/20/30; sau Confirm mọi thứ khoá.

**Code:**
- Server: `server/src/routes/campaigns.js`, `server/src/data/campaigns.js` (`writeCampaign` l.168, `closeCampaign` l.191, `publicView`, `accepting`), `server/src/campaign-validation.js` (`validateCampaign`, `windows`), `server/src/routes/interviewSetup.js`, `server/src/data/interviewSetup.js` (`validate` l.70, chồng khung giờ l.145, `guards`, `writeSetup` l.189).
- Client: `client/src/pages/PublicCampaign.jsx`, `CampaignEditor.jsx`, `InterviewSetup.jsx`.
- Contract: `docs/api/02-campaigns.md`, `docs/api/03-interview-setup.md`.
- Test: `r1-campaign-publish.test.js`, `campaign-state.test.js`, `interview-setup.test.js`, `s1-campaign-setup.test.js` (assertion của Anh: `assert.equal(injected.status, 404)`), `r7-campaign-setup-lock.test.js`.

**Câu dễ bị hỏi:**
- "Publish thiếu trường bị từ chối ở đâu: front end, API hay cả hai?" → cả hai; chỉ ra hàm validate ở server và chỗ client hiện lỗi theo `fields`.
- "Vì sao `writeCampaign` gọi `assertNotConfirmed` trước khi ghi? Bỏ đi thì test nào đỏ?"
- "Close Applications làm gì với dữ liệu, ai được gọi?"
- "`APP_TODAY` là gì, sao không dùng giờ máy?" (`server/src/config.js`).
- AI-LOG: entry P4-24127014-14 (assertion tự viết, `Tool: none` cho phần đó); incident 3 (fixture setup-lock sai, `npm test` 31/32 bắt được, sửa ở `b99ac36`); incident 4 (nút Close Applications biến mất sau khi lưu draft).

### 5.2 Nguyễn Trường Sơn (24127233) — C5, C6, C7, C10; route 04, 06; R2, R3, R4, R8 assessment; S4, S5

**Phải nắm nghiệp vụ:** form cố định; CV PDF ≤ 5 MB, statement ≤ 300 từ, chọn khung giờ từ slot của CLB; mỗi người một đơn mỗi vị trí, vị trí thứ hai được; quyết định trên A14 không đổi A15; note nội bộ chỉ Executive thấy; interviewer chỉ thấy phỏng vấn và CV được giao, mỗi phỏng vấn một assessment, sau Confirm.

**Code:**
- Server: `server/src/routes/applications.js` (multer `memoryStorage`, `fileSize` l.25, vai từng route l.31–81), `server/src/data/applications.js` (`createApplication` l.253, kiểm `%PDF-` l.296, 409 l.303, `filters` l.101 allow-list sort/filter cho S1, `changeApplication` l.209, `applicationCv` l.422, `detail` l.87), `server/src/routes/assessments.js`, `server/src/data/assessments.js` (`authorize` l.84, `validate` l.162, `createAssessment` l.184).
- Client: `ApplicationSubmit.jsx`, `application-form.mjs`, `MyApplications.jsx`, `ApplicationScreening.jsx`, `screening-query.mjs`, `useScreeningResource.js`, `InterviewerSchedule.jsx`, `InterviewAssessment.jsx`.
- Contract: `docs/api/04-applications.md`, `docs/api/06-assessments.md` (dòng `## Changes` của S5 ngày 05/12).
- Test: `r2-…`, `r3-r4-…`, `r8-assessments.test.js`, `s1-applications.test.js`, `s4-…`, `s5-…`, `applications-*.test.js`.

**Câu dễ bị hỏi:**
- "Vì sao kiểm `%PDF-` mà không tin MIME hay tên file?" (test "S5 an HTML file named cv.pdf…").
- "File lưu tên gì, ở đâu? Tên `../../index.js` thì sao?" (`randomUUID() + '.pdf'` ở `server/src/data/applications.js:312`, ghi vào `UPLOAD_DIR`; khi đọc kiểm `basename` và `realpath`).
- "CV của interviewer bị chặn ở dòng nào?" (`applicationCv` nhánh `interviewer`).
- "Trên màn F10, Load CV chỉ tải về chứ không hiện trong trang. Vì sao?" (`InterviewAssessment.jsx` ~l.130; rubric chỉ yêu cầu xem được CV được giao).
- AI-LOG/HARNESS: **incident 8** (Codex commit `622ccbe` có `assert.fail` giữ chỗ; xây lại chuỗi #170–#174 từ `cfae0fd`; thầy đã chấp nhận ngày 07/12, `622ccbe` không tính); entry P4-24127233-28; incident 9 (giới hạn độ dài tìm kiếm đếm sau khi bỏ dấu); incident 10 (tên CV tiếng Việt bị lỗi mã hoá); S5 đổi assertion vì rule đổi (#109, human gate).

### 5.3 Nguyễn Tiến Minh (24127079) — C2, C8, C9, C11; nền chung; route 01, 05, 07; R5, R6, R7, R8 kết quả; S1 sign-in, S2, S3; harness

**Phải nắm nghiệp vụ:** đăng nhập ba vai, mỗi vai home riêng, route bảo vệ quay lại `from`; lịch nháp first-fit (Q-01), chỉ đơn Shortlisted, interviewer đúng vị trí, phòng và ứng viên không trùng giờ; Conflict nêu rõ trùng với buổi nào và trùng gì; Unassigned kèm lý do; Confirm bị từ chối khi còn Unassigned/Conflict; sau Confirm read-only; Pass/Fail từng đơn, Publish một lần, notification trong app.

**Code:**
- Server nền: `server/src/app.js` (`createApp`; S3: server không cài `cors()`, nên origin lạ không nhận header CORS, front end đi qua proxy cùng origin), `server/src/config.js` (chỗ duy nhất đọc env, S2), `server/src/db.js` (`withTransaction`), `server/src/errors.js`, `server/src/middleware/auth.js` (`requireAuth` dùng `jwt.verify` với `algorithms: ['HS256']`, `requireRole`), `db/schema.sql`, `server/src/seed.js`.
- Lịch: `server/src/schedule.js` (`overlaps` l.10, `slotProblems` l.30, `generateRows` l.40, `unassignedReason` l.80, `markConflicts` l.92, `confirmProblems` l.130), `server/src/data/schedule.js` (`loadContext`, `saveDraft`, `confirmSchedule`, `assertNotConfirmed` l.132 với `FOR SHARE`), `server/src/routes/schedule.js`.
- Kết quả: `server/src/routes/results.js` (`assertOpen`, publish trong transaction).
- Client chung: `client/src/App.jsx` (router, guard vai), `client/src/lib/api.js` (một helper, gắn Bearer, đọc lỗi), `client/src/lib/auth.jsx` (`useAuth`), `client/src/lib/session.js`, `client/src/lib/useApi.js`, `client/vite.config.js` (proxy `/api`), `SignIn.jsx`, `InterviewScheduling.jsx`, `ConfirmSchedule.jsx`, `Results.jsx`.
- Contract: `docs/api/01-auth.md`, `05-schedule.md`, `07-results.md`, `README.md`.
- Test: `auth.test.js`, `foundation.test.js`, `schedule.test.js`, `confirm.test.js`, `results.test.js`.
- Harness: `CLAUDE.md`, `.githooks/pre-commit` + `scripts/pre-commit.test.mjs`, `.github/workflows/ci.yml`, `HARNESS.md`, `checks/gates-final.txt`.

**Câu dễ bị hỏi:**
- "Conflict check nhìn ứng viên ở đâu? Test nào đỏ nếu bỏ?" → `markConflicts` dòng `applicant(other) === applicant(row)`; "R5 a student never has two overlapping interviews", "R6 moving A01 and A02 …".
- "Read-only sau Confirm được chặn ở front end, API hay cả hai?" → cả hai; API là `assertNotConfirmed` (409) ở mọi route ghi; client chỉ ẩn/khoá nút.
- "`FOR SHARE` để làm gì?" (một ghi đang chờ không lọt qua sau khi Confirm commit; test "R7 setup write queued behind a real Confirm…").
- "Vì sao `jwt.verify` có `algorithms`?" (chặn `alg: none`, test auth).
- "Gói `motion`/`jsonwebtoken`/`bcryptjs` làm gì, không có thì phải tự viết gì?"
- AI-LOG/HARNESS: incident 6 (decision gửi dạng mảng làm sập server), incident 7 (401 trễ của token cũ đăng xuất phiên mới), incident 11 (bảng lịch không đọc được ở 360/768), incident 12 (Save Changes nhận cùng một đơn hai lần); human gates; vì sao không cố tình làm linter đỏ (entry P4-24127079-33, Rejected).

## 6. Hỏi chéo trên main flow (ai cũng phải trả lời được)

| Câu | Đáp án ngắn | Ở đâu |
|---|---|---|
| Request đi từ màn hình tới DB thế nào? | Component → `client/src/lib/api.js` → proxy `/api` (vite) → Express router → `requireAuth`/`requireRole` → `data/*.js` → `pg` với `$1` | `client/vite.config.js`, `server/src/app.js` |
| Token lưu ở đâu, hết hạn khi nào? | Context `useAuth` (`client/src/lib/auth.jsx`, `session.js`); JWT HS256 8 giờ | `server/src/middleware/auth.js` |
| Vì sao không ghép chuỗi SQL? | S1: luôn tham số `$1`; sort/filter so với allow-list | `server/src/data/applications.js` `filters` |
| Ngày nghiệp vụ lấy từ đâu? | `APP_TODAY` trong `config.js`, không phải giờ máy | `server/src/config.js` |
| Reload mà dữ liệu còn? | Mọi thứ ở PostgreSQL; màn hình tự tải lại qua API | Network tab |
| Hai đơn A14/A15 độc lập ra sao? | Mỗi đơn một dòng; `changeApplication` chỉ sửa đúng `id` | test R4 |

## 7. Lịch chuẩn bị

| Khi | Việc | Ai |
|---|---|---|
| Tối 07/12 | Đọc mục 5 phần mình; làm 4 việc ở đầu mục 5 | cả 3 |
| Tối 07/12 | Cài và chạy thử laptop dự phòng ở `final` | Sơn |
| Sáng 08/12 | Tập demo nguyên kịch bản mục 3 từ máy tắt hẳn, bấm giờ | cả 3 |
| Sáng 08/12 | Hỏi chéo 15 phút: Anh hỏi Sơn, Sơn hỏi Minh, Minh hỏi Anh, dùng câu ở mục 5–6, assistant tắt | cả 3 |
| 12:30 08/12 | Có mặt, seed, bật server, đăng nhập 3 cửa sổ | Minh |
