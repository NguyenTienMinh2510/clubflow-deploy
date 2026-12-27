# PA#6 — Chuẩn bị demo và vấn đáp

Buổi: thứ Ba 29/12/2026, 13:30–17:10, **online trên Google Meet**; giờ dự kiến và link Meet của giám khảo theo danh sách trên Classroom. Vào Meet trước giờ dự kiến ít nhất 15 phút. Rubric: `PA6-rubric-final-demo-and-oral.pdf` (Classroom, bản có lịch 29/12).
Điểm nhóm = **build 60** (F1–F11) + **LLM workflow 40** (W1–W4). Điểm mỗi người = điểm nhóm × hệ số; hệ số lấy từ % chia việc trong `SELF_ASSESSMENT_REPORT.pdf`, bị chặn trên theo mức vấn đáp A–E (E = 0). Vấn đáp không có điểm riêng.

## 0. Ba điều quyết định điểm

1. **Laptop demo ở đúng tag `demo-2` (`4c00da7`).** Tag này là `final` (`fdc14b4`, bản đã nộp) cộng UI mới thầy cho phép (#205, #207) và màu, hiệu ứng của #218; server không đổi. Tag `demo` (`f01848f`) là bản trước #218, giữ làm bản dự phòng; video nộp quay trên giao diện đó. Nhóm chạy `git log -1` và `git status` trên màn hình share: commit đã push, không có thay đổi chưa commit. Trước khi lên: `git checkout demo-2`, `git status` sạch. Đừng merge thêm gì vào máy demo (kể cả file này) rồi để HEAD lệch. Tag `demo-2` chưa có bản cập nhật của tài liệu này: đọc `docs/pa6/` trên GitHub (nhánh `main`) hoặc lưu một bản ngoài repo trước khi checkout.
2. **Hai đơn của ví dụ phải tạo ngay trong buổi demo.** Seed đã có A01/A02 của `studentA`, nên demo dùng `studentB` nộp hai đơn mới (A14 Content, A15 Communications), giống video.
3. **Lúc vấn đáp, assistant phải tắt.** Được dùng editor, terminal, `git show`, `git blame`, DevTools, chạy test. Nói "em chưa biết, em tra" rồi tra bằng công cụ thì được điểm; đoán bừa thì không.

## 1. Lịch slot (khoảng 15 phút)

| Phần | Thời gian | Ai |
|---|---|---|
| Kiểm tra commit | 30 s | Minh chạy `git log -1`, `git status` trên laptop demo, share cả màn hình |
| Slides | 30 s | Minh |
| Main flow + tính năng còn lại | 5 phút | Cả nhóm, mỗi người nói phần mình (mục 3); giám khảo hỏi thêm tính năng flow chưa cho thấy |
| LLM workflow | 4 phút | Cả nhóm, mở bằng chứng trong repo (commit, file và dòng, CI run, entry `AI-LOG.md`) |
| Vấn đáp | ~1½ phút mỗi người | Từng người một, bạn không được nhắc; assistant tắt trên mọi máy |

## 2. Trước giờ lên (checklist chung)

| Việc | Ai | Lệnh hoặc cách kiểm |
|---|---|---|
| Laptop demo: Minh. Laptop dự phòng: Sơn, cùng tag `demo-2` | Minh, Sơn | `git fetch origin tag demo-2 && git checkout demo-2`, rồi `git rev-parse --short HEAD` ra `4c00da7` và `git status` sạch (không dùng `git fetch --tags`: máy còn tag `final` cũ sẽ báo "would clobber existing tag" và dừng) |
| PostgreSQL 17 chạy trên máy, không phụ thuộc mạng phòng | Minh, Sơn | `cd server && npm run seed && npm start` |
| Front end đã build | Minh, Sơn | `cd client && npm run build && npx vite preview` |
| 4 cửa sổ trình duyệt, mỗi vai một cửa sổ (profile riêng hoặc ẩn danh), đã đăng nhập sẵn; cửa sổ studentA điền sẵn form Event Operations, chưa Submit (dùng cho F5) | Minh | exec, studentB, int-content, studentA |
| DevTools mở tab Network ở cửa sổ Executive | Minh | |
| File `cv.pdf` hợp lệ, một file không phải PDF, một PDF > 5 MB để thử lỗi | Sơn | để trên Desktop |
| Mỗi người một máy riêng, vào Meet bằng camera và mic, repo ở tag `demo-2`; share **cả màn hình** (không share một tab) | cả 3 | |
| Sạc, mạng ổn định, thẻ sinh viên giơ lên camera đầu slot | cả 3 | |
| Tập demo một lần từ máy tắt hẳn trong một cuộc Meet, bấm giờ ≤ 5 phút | cả 3 | tối 28/12 hoặc sáng 29/12 |
| Video dự phòng mở sẵn: `nop-PA6/…_main-flow.mp4` | Minh | |

Tài khoản (đều ở `BACKEND.md` §3): `exec@clubflow.test / exec-demo`, `studentb@clubflow.test / studentb-demo`, `int-content@clubflow.test / int-content-demo`.

## 3. Kịch bản main flow (5 phút) và ai nói

Người cầm chuột: Minh. Ai sở hữu bước nào thì nói bước đó.

| # | Bước | Vai / cửa sổ | Người nói | F |
|---|---|---|---|---|
| 1 | Sign in, mỗi vai về home riêng; mở URL của vai khác bị đưa về home của vai mình (`RequireRole`) | cả 3 | Minh | F2 |
| 2 | Campaign editor: Publish khi thiếu tên → lỗi từng ô; **Save as Draft**; Preview; Publish (rubric F3 kể đủ ba nút) | Executive | Anh | F3 |
| 3 | Interview setup: interviewer theo vị trí, khung giờ, phòng, slot 20 phút, Save | Executive | Anh | F4 |
| 4 | studentB **Sign out** trước (cửa sổ đã đăng nhập sẵn); trang chiến dịch công khai; Apply → chuyển sang sign-in rồi quay lại form | Visitor → studentB | Anh | F1 |
| 5 | Nộp Content (PDF, statement, khung giờ: **Select all hàng 09:00 và hàng 10:00**, 6 khung) → A14; nộp Communications (Select all hàng 09:00) → A15; nộp lại Content → "You already applied…" rồi bấm **Open existing application A14** (rubric F5: "the same position again opens the existing application") | studentB | Sơn | F5 |
| 6 | My applications: 3 dòng (A13 Event Operations có sẵn trong seed); kiểm hai dòng mới A14, A15 đều Submitted | studentB | Sơn | F6 |
| 7 | Review: thống kê, search, filter, sort, CSV; drawer CV + statement cạnh list; note; Shortlist A14, A15; **Reject A12 và A13** (còn đơn Submitted thì Confirm trả 409, `confirmProblems` `server/src/schedule.js:135`); reload giữ nguyên | Executive | Sơn | F7 |
| 8 | Close Applications (quyết định Q-03 của product owner) | Executive | Anh | F3 |
| 9 | Generate Draft → A14 10:00, A15 09:20, **A08 Unassigned** (Hoàng Thảo Vy chỉ chọn 11:00–12:00, Phạm Minh Đức rảnh tới 11:00); Edit A14 sang 09:20 → A01, A06, A14, A15 thành Conflict, A14 ghi "same applicant Lý Gia Hân" (A06 trùng Room A); Confirm → 409 liệt kê A01, A06, A14, A15 Conflict và A08 Unassigned; Resolve A14 về 10:00; Setup: availability Phạm Minh Đức đến 12:00, Save; Schedule: A08 **+ Assign Slot** 11:00, Phạm Minh Đức, Room A, Save → mọi dòng Proposed | Executive | Minh | F8 |
| 10 | Approve & Confirm; lịch và chiến dịch read-only | Executive | Minh | F9 |
| 11 | studentB thấy giờ, phòng phỏng vấn | studentB | Sơn | F6 |
| 12 | Interviewer: chỉ thấy phỏng vấn của mình, Load CV, gửi một assessment | int-content | Sơn | F10 |
| 13 | Results: Pass/Fail **mọi** dòng (thiếu một dòng thì Publish báo "Cannot publish: no decision for …"), Publish Results → "Results are published and read-only.", nút Pass/Fail biến mất | Executive | Minh | F11 |
| 14 | studentB: notification trong app + kết quả trên từng đơn | studentB | Minh | F11 |

Tính năng flow không cho thấy mà giám khảo có thể hỏi thêm (rubric F1–F11 đòi đủ, thiếu một ý là F đó chỉ 1/2 điểm):

| F | Ý rubric chưa có trong 14 bước | Cách cho thấy | Ai |
|---|---|---|---|
| F2 | Sign out; đã sign out mở route bảo vệ → sign-in → quay lại đúng route | Cửa sổ studentB: Sign out, dán URL `My applications`, đăng nhập lại | Minh |
| F3 | Thêm và xoá dòng vị trí; ngày đóng trước ngày mở bị từ chối từng ô | Làm ở bước 2 trước khi Publish | Anh |
| F5 | Chiến dịch đã đóng: báo lỗi và giữ nguyên dữ liệu đã nhập | Không dùng studentB: đã nộp cả 3 vị trí, server kiểm "đã nộp" trước "đã đóng" (`server/src/data/applications.js` ~l.303) nên chỉ ra lỗi duplicate. Trước giờ demo, cửa sổ thứ 4 đăng nhập studentA, điền form Event Operations tới bước cuối, chưa Submit; sau bước 8 mới bấm Submit → "This campaign is not accepting applications." | Sơn |
| F7 | Pagination; Reject một đơn seed; đóng drawer vẫn giữ filter | Ở bước 7 | Sơn |
| F8 | Unassigned kèm lý do; + Assign Slot; export | Ở bước 9 | Minh |

## 4. Build checks: chuẩn bị sẵn từng ca lỗi

Giám khảo chọn 2 rule server và 1 kiểm tra vai. Mỗi ca: thao tác, câu báo lỗi trên màn, **reload thấy dữ liệu không đổi**, và người đó chỉ được dòng code từ chối.

| Ca lỗi (rule) | Người trả lời | Dòng code từ chối | Test |
|---|---|---|---|
| Publish thiếu trường / ngày sai (R1) | Anh | `server/src/campaign-validation.js` `validateCampaign` (~l.111), gọi từ `server/src/data/campaigns.js` `writeCampaign` (~l.168) | `r1-campaign-publish.test.js` |
| CV không phải PDF, > 5 MB, statement > 300 từ, khung giờ lạ, chiến dịch đã đóng (R2, S5) | Sơn | `server/src/routes/applications.js:25` (multer `fileSize`); `server/src/data/applications.js:296` (`%PDF-`) | `r2-application-validation.test.js`, `s5-applications-upload.test.js` |
| Nộp lại cùng vị trí (R3) | Sơn | `server/src/data/applications.js:303` → 409 | `r3-r4-application-independence.test.js` |
| Shortlist A14 không đổi A15 (R4) | Sơn | `changeApplication` `server/src/data/applications.js:209` | `r3-r4-…test.js` |
| Conflict, nhất là cùng ứng viên (R5, R6) | Minh | Khi sửa tay (R6): `server/src/schedule.js:92` `markConflicts`, dòng 100 so `applicant(other) === applicant(row)`. Khi Generate (R5): `generateRows`, dòng 56 bỏ qua giờ ứng viên đã bận | `schedule.test.js`: R6 "R6 moving A01 and A02 … Conflict"; R5 "R5 a student never has two overlapping interviews" |
| Confirm khi còn Unassigned/Conflict (R7) | Minh | `server/src/schedule.js:130` `confirmProblems` | `confirm.test.js` |
| Sửa lịch, chiến dịch, setup, đơn sau Confirm (R7) | Minh (helper), Anh (campaign/setup), Sơn (đơn) | `server/src/data/schedule.js:132` `assertNotConfirmed` → 409 "The schedule is confirmed and read-only." | `r7-campaign-setup-lock.test.js`, `confirm.test.js` |
| Assessment: chỉ interviewer được giao, một lần, sau Confirm (R8) | Sơn | `server/src/data/assessments.js` `authorize` (~l.84), `createAssessment` (~l.184) | `r8-assessments.test.js` |
| Pass/Fail và Publish (R8 kết quả) | Minh | `server/src/routes/results.js` | `results.test.js` |
| Interviewer mở CV không được giao (S4) | Sơn | `server/src/data/applications.js:422` `applicationCv` | `s4-applications-assessments.test.js` |
| Applicant tìm note sàng lọc (S4) | Sơn | `detail(a, executive)` `server/src/data/applications.js:87`: note chỉ khi `executive` | `s4-…test.js` "no private note…" |
| Vai khác gọi endpoint (S4) | Minh | `server/src/middleware/auth.js:25` `requireRole`; mỗi router khai vai, ví dụ `routes/schedule.js:22` | `s4-…test.js` "studentA cannot screen…" |

Thử bằng `curl` cho ca sai vai (để sẵn trong terminal, token lấy từ DevTools → Application/Network):

```sh
curl -i http://localhost:3001/api/applications/statistics -H "Authorization: Bearer <token của studentB>"   # 403
curl -i http://localhost:3001/api/applications/A01/cv -H "Authorization: Bearer <token của int-events>"       # 403
```

**Reload giữ phiên đăng nhập (F2):** sau reload client gọi `GET /api/auth/me` (`docs/api/01-auth.md` l.85) để hỏi lại server người đang đăng nhập; token thiếu hoặc lạ → 401 và về sign-in. Phần này không có điểm riêng: rubric hiện tại chỉ chấm F1–F11 và W1–W4. Minh chỉ được chỗ gọi: `client/src/App.jsx:402` (`RoleHome` gọi `useApi('/api/auth/me')`) và `client/src/pages/ApplicationSubmit.jsx:42` (điền sẵn thông tin sinh viên).

## 5. Phần vấn đáp: mỗi người

Rubric nói rõ: hỏi từ `git log --author`, một dòng bất kỳ trên main flow (kể cả code của bạn hoặc của AI), một entry trong `AI-LOG.md`/`HARNESS.md`, hoặc thứ demo vừa cho thấy. Commit dưới tên người khác là câu hỏi của người đó.

Mỗi người tự làm 5 việc này, ghi câu trả lời ngắn vào giấy hoặc note riêng (không mang assistant vào):

1. `git log demo-2 --author="<lọc>" --no-merges --oneline | head -40`, với `<lọc>`: Anh `24127014`, Minh `Tiến Minh`, Sơn `Truong Son\|Trường Sơn` (Sơn commit dưới tên không dấu, 24 commit bằng email noreply GitHub; lọc theo tên có dấu chỉ ra 1 commit). Chọn 8–10 commit quan trọng nhất, với mỗi cái trả lời được *đổi gì, vì sao, kiểm tra bằng gì, revert thì vỡ gì*.
2. Đi hết phần code mình sở hữu (bảng dưới), tự giải thích từng hàm bằng lời của mình.
3. Đọc entry AI-LOG của mình và các incident trong `HARNESS.md` liên quan: AI sai ở đâu, check nào bắt được, sửa ở commit nào.
4. Đọc qua phần của hai bạn kia đủ để trả lời câu hỏi kiểu "dòng này làm gì" trên main flow.
5. Nói được **trace luồng** của từng bước mình (mục "Trace" mỗi người): bấm nút → component → `client/src/lib/api.js` → endpoint → router (vai) → hàm `data/*.js` → bảng DB → câu trả lời → màn cập nhật. Mở DevTools → Network chỉ đúng request đó. Tự kiểm: người hỏi chéo chỉ vào một dòng bất kỳ trong trace, mình nói được bỏ dòng đó thì vỡ gì và test nào đỏ.

### 5.1 Phạm Nhựt Anh (24127014) — C1, C3, C4; route 02, 03; R1; R7 phần campaign/setup

**Phải nắm nghiệp vụ:** một chiến dịch `sab-2026`; draft → preview → publish; ngày mở/đóng và thứ tự mốc thời gian; vị trí có quota, mô tả, yêu cầu; Close Applications sớm (Q-03); interview setup: interviewer gán theo vị trí, khung giờ rảnh không chồng nhau, phòng, độ dài slot 15/20/30; sau Confirm mọi thứ khoá.

**Code:**
- Server: `server/src/routes/campaigns.js`, `server/src/data/campaigns.js` (`writeCampaign` l.168, `closeCampaign` l.191, `publicView`, `accepting`), `server/src/campaign-validation.js` (`validateCampaign`, `windows`), `server/src/routes/interviewSetup.js`, `server/src/data/interviewSetup.js` (`validate` l.70, chồng khung giờ l.145, `guards`, `writeSetup` l.189).
- Client: `client/src/pages/PublicCampaign.jsx`, `CampaignEditor.jsx`, `InterviewSetup.jsx`.
- Contract: `docs/api/02-campaigns.md`, `docs/api/03-interview-setup.md`.
- Test: `r1-campaign-publish.test.js`, `campaign-state.test.js`, `interview-setup.test.js`, `s1-campaign-setup.test.js` (assertion của Anh: `assert.equal(injected.status, 404)`), `r7-campaign-setup-lock.test.js`.

**Trace:**
- Publish (F3, R1): `CampaignEditor.jsx` → `POST /api/executive/campaigns/:campaignId/publish` → `routes/campaigns.js` (vòng `draft/preview/publish`, `...executive`) → `writeCampaign` → `assertNotConfirmed` → `validateCampaign(…, publish=true)` → `400` kèm `fields` → client hiện lỗi cạnh từng ô; hợp lệ thì ghi bảng campaigns.
- Close Applications (Q-03): `POST /api/executive/campaigns/:campaignId/close-applications` → `closeCampaign` → `accepting()` trả false → `createApplication` từ chối 409.
- Setup (F4): `InterviewSetup.jsx` tải `GET …/interview-setup`, `/rooms`, `/interviewers` → Save `PUT …/interview-setup` → `writeSetup` → `validate` (khung giờ chồng nhau l.145, slot 15/20/30).
- Trang công khai (F1): `PublicCampaign.jsx:22–24` → `GET /api/campaigns` (không cần token), lấy `campaigns[0]` → `server/src/routes/campaigns.js:7` → `listCampaigns` → `publicView`. Apply chưa đăng nhập → `App.jsx` bọc route bằng `RequireRole`, logic giữ `from` ở `client/src/lib/auth.jsx` → sign-in rồi quay lại form; form gọi `GET /api/campaigns/:campaignId` (`ApplicationSubmit.jsx:41`, request của C5). Khi demo chỉ đúng hai request ở hai màn.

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

**Trace:**
- Nộp đơn (F5, R2, R3, S5): `ApplicationSubmit.jsx` (`application-form.mjs` chặn trước: PDF, 5 MB, 300 từ) → `POST /api/applications` multipart → `routes/applications.js` (multer `fileSize` 5 MB) → `createApplication` → kiểm `%PDF-` l.296 → trùng vị trí 409 l.303 (client bắt ở `ApplicationSubmit.jsx:231–232`, gọi `findDuplicate` l.164, hiện nút Open existing application) → chiến dịch đóng 409 → `assertNotConfirmed` → ghi file `randomUUID().pdf` + dòng applications trong một transaction.
- My applications (F6, S4): `MyApplications.jsx` → `GET /api/applications` → vai applicant: `rows` lọc `a.applicant_id=$2` (`server/src/data/applications.js` l.49).
- Review (F7, R4): `ApplicationScreening.jsx` + `screening-query.mjs` (query trên URL nên đóng drawer giữ filter) → `GET /api/applications?…` (`filters` allow-list), `/statistics`, `/export.csv`, `/:id/cv` → Shortlist/Reject `PATCH /api/applications/:id/screening`, note `PATCH …/:id/note` (`ApplicationScreening.jsx` l.576) → `changeApplication` chỉ sửa đúng `id`.
- Assessment (F10, R8): `InterviewerSchedule.jsx` → `GET /api/interviews` → `InterviewAssessment.jsx` → `POST /api/interviews/:id/assessment` → `authorize` (đúng interviewer, lịch đã confirm) → `createAssessment` (một lần).

**Câu dễ bị hỏi:**
- "Vì sao kiểm `%PDF-` mà không tin MIME hay tên file?" (test "S5 an HTML file named cv.pdf…").
- "File lưu tên gì, ở đâu? Tên `../../index.js` thì sao?" (`randomUUID() + '.pdf'` ở `server/src/data/applications.js:312`, ghi vào `UPLOAD_DIR`; khi đọc kiểm `basename` và `realpath`).
- "CV của interviewer bị chặn ở dòng nào?" (`applicationCv` nhánh `interviewer`).
- "Trên màn F10, Load CV chỉ tải về chứ không hiện trong trang. Vì sao?" (`InterviewAssessment.jsx` ~l.132; rubric chỉ yêu cầu xem được CV được giao).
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

**Trace:**
- Sign-in (F2): `SignIn.jsx` → `POST /api/auth/login` (bcrypt so mật khẩu, ký JWT HS256 8 giờ) → `auth.jsx` lưu user + token → điều hướng `from` hoặc home theo vai; reload → `GET /api/auth/me`; 401 → xoá phiên, về sign-in.
- Generate (F8, R5, R6): `InterviewScheduling.jsx` → `POST /api/campaigns/:campaignId/schedule/generate` → `scheduleRouter.use(…, requireRole('executive'))` → `loadContext` → `generateRows` (first fit Q-01, chỉ Shortlisted) → `markConflicts` → lưu draft. Edit/Save → `PATCH …/schedule` → `markConflicts` chạy lại.
- Confirm (F9, R7): `ConfirmSchedule.jsx` → `POST …/schedule/confirm` → `confirmProblems` (còn Unassigned/Conflict hay còn nhận đơn → 409 nêu tên đơn) → status `confirmed` → mọi route ghi sau đó gặp `assertNotConfirmed` → 409.
- Results (F11): `Results.jsx` → `PATCH /api/campaigns/:campaignId/results` (Pass/Fail) → `POST …/results/publish` (transaction, tạo notification) → studentB `GET /api/notifications` + `GET /api/applications`.
- Commit của Minh nằm trong màn của bạn khác (giám khảo `git blame` ra tên Minh là câu của Minh): `a82d87d` (auth thật), `a156b36` (lịch thật), `73d04ef` (kết quả thật, chạm `MyApplications.jsx`, `InterviewAssessment.jsx`…), `3046ddd` (`app.js`, config, auth middleware). Chạy `git show --stat <hash>` từng cái.

**Câu dễ bị hỏi:**
- "Conflict check nhìn ứng viên ở đâu? Test nào đỏ nếu bỏ?" → `markConflicts` dòng `applicant(other) === applicant(row)`; bỏ thì đỏ "R6 moving A01 and A02 …". Lúc Generate là dòng 56 của `generateRows`; bỏ thì đỏ "R5 a student never has two overlapping interviews".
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
| Tối 28/12 | Đọc mục 5 phần mình; làm 5 việc ở đầu mục 5 | cả 3 |
| Tối 28/12 | Cài và chạy thử laptop dự phòng ở `demo-2` (chỉ về `demo` khi cả nhóm quyết định quay lại bản cũ) | Sơn |
| Sáng 29/12 | Tập demo nguyên kịch bản mục 3 từ máy tắt hẳn, bấm giờ | cả 3 |
| Sáng 29/12 | Hỏi chéo 15 phút: Anh hỏi Sơn, Sơn hỏi Minh, Minh hỏi Anh, dùng câu ở mục 5–6, assistant tắt | cả 3 |
| 12:45 29/12 | Có mặt, seed, bật server, đăng nhập 4 cửa sổ (mục 2) | Minh |

## 8. Checklist tự kiểm kiến thức (assistant tắt)

Cách dùng: mỗi ô chỉ đánh dấu khi **nói thành lời** được câu trả lời và **chỉ ra bằng công cụ** (editor, `git show`, `git blame`, DevTools, chạy test). Đọc lại doc không tính. Ô nào chưa chắc: ghi "tra bằng gì" bên cạnh, đó cũng là câu trả lời được điểm ("em chưa biết, em tra"). Lúc hỏi chéo (mục 7), người hỏi chọn ngẫu nhiên 5 ô của người kia; sai từ 2 ô trở lên thì người đó đọc lại phần Trace và hỏi lại.

### 8.1 Chung, cả 3 người

- [ ] Vẽ được kiến trúc slide 2 bằng lời: React (Vite) → proxy `/api` → Express → `requireAuth`/`requireRole` → `data/*.js` → PostgreSQL 17.
- [ ] Chỉ được `client/src/lib/api.js`: gắn `Authorization: Bearer`, đọc dạng lỗi chung (`error.code`, `message`, `fields`).
- [ ] Giải thích được `config.js` là chỗ duy nhất đọc env và `APP_TODAY` dùng cho luật nghiệp vụ.
- [ ] Giải thích được vì sao mọi SQL dùng `$1` và sort/filter đi qua allow-list.
- [ ] Giải thích được `withTransaction` và `assertNotConfirmed` (`FOR SHARE`): vì sao cả hai nằm trong mọi route ghi.
- [ ] Biết 3 tài khoản demo, vai, home của từng vai; biết A14/A15 được tạo trong buổi demo, A01/A02 là seed.
- [ ] Mở Network tab, chỉ đúng request của bước vừa làm, đọc status và body.
- [ ] Chạy được một test đơn lẻ: `cd server && node --test test/<file>.test.js`, và đọc được kết quả.
- [ ] Trả lời được 6 câu hỏi chéo ở mục 6.
- [ ] Nói được ý nghĩa của 3 thứ trong log: `Rejected`, `Tool: none`, human gate. Kể được incident 8 (vì sao chuỗi test #170–#174 được xây lại).
- [ ] Với mỗi gói trong `server/package.json` và `client/package.json` (`express`, `pg`, `jsonwebtoken`, `bcryptjs`, `multer`, `react-router-dom`, `motion`): làm gì, bỏ đi thì phải tự viết gì.

### 8.2 Phạm Nhựt Anh

- [ ] 8–10 commit của mình (`--author=24127014`): mỗi cái nói được đổi gì, vì sao, kiểm bằng gì, revert thì vỡ gì.
- [ ] Trace Publish: chỉ đúng route trong `routes/campaigns.js`, `writeCampaign`, `validateCampaign`, chỗ client hiện `fields` cạnh ô.
- [ ] Publish thiếu tên, ngày đóng trước ngày mở: bị chặn ở client và ở API. Chứng minh API chặn bằng test `r1-campaign-publish.test.js` hoặc `curl`.
- [ ] Draft khác Preview khác Publish ở đâu trong code.
- [ ] Close Applications: endpoint, vai được gọi, `accepting()` đổi thế nào, vì sao (Q-03), và ảnh hưởng tới nộp đơn và Confirm.
- [ ] Interview setup: chỗ chặn khung giờ chồng nhau (`interviewSetup.js` ~l.145), slot 15/20/30, interviewer gán nhiều vị trí.
- [ ] Bỏ `assertNotConfirmed` trong `writeCampaign`/`writeSetup` thì test nào đỏ (`r7-campaign-setup-lock.test.js`).
- [ ] Trang công khai: route không cần token, `publicView` giấu gì; Apply chưa đăng nhập đi đâu rồi quay lại.
- [ ] Entry P4-24127014-14 (assertion tự viết), incident 3 (`b99ac36`), incident 4: AI sai gì, check nào bắt được.

### 8.3 Nguyễn Trường Sơn

- [ ] 8–10 commit của mình (`--author="Truong Son\|Trường Sơn"`): đổi gì, vì sao, kiểm bằng gì, revert thì vỡ gì.
- [ ] Trace nộp đơn: `application-form.mjs` chặn trước → multer 5 MB → `%PDF-` → 409 trùng vị trí → 409 chiến dịch đóng → lưu file + dòng trong một transaction.
- [ ] Vì sao kiểm `%PDF-` chứ không tin MIME hay tên file; file lưu tên gì, ở đâu; tên `../../x` bị chặn ở đâu khi đọc.
- [ ] Nộp lại cùng vị trí: client bắt 409 ở `ApplicationSubmit.jsx` ~l.231, hiện nút Open existing application.
- [ ] My applications chỉ thấy đơn của mình: dòng lọc `a.applicant_id=$2` (`data/applications.js` ~l.49).
- [ ] Review: filter nằm trên URL (`useSearchParams`) nên đóng drawer vẫn giữ; allow-list trong `filters`; CSV export; pagination.
- [ ] Shortlist A14 không đổi A15: `PATCH /:id/screening` → `changeApplication`; test R4 nào bảo vệ.
- [ ] Note nội bộ: `detail(a, executive)` chỉ trả note cho Executive; test "no private note…".
- [ ] Interviewer: `applicationCv` nhánh interviewer chặn CV không được giao; `authorize` + `createAssessment` (đúng người, sau Confirm, một lần).
- [ ] Incident 8 (`622ccbe` → xây lại từ `cfae0fd`), 9, 10, entry P4-24127233-28, S5 đổi assertion (#109).

### 8.4 Nguyễn Tiến Minh

- [ ] 8–10 commit của mình (`--author="Tiến Minh"`), cả 4 commit chạm màn của bạn khác (`a82d87d`, `a156b36`, `73d04ef`, `3046ddd`).
- [ ] Trace sign-in: bcrypt so mật khẩu (có hash giả khi không có user, vì sao), JWT HS256 8 giờ, `algorithms: ['HS256']` chặn `alg: none`.
- [ ] Guard `RequireRole` (`client/src/lib/auth.jsx`, dùng trong `App.jsx`): chưa đăng nhập → sign-in kèm `from`; sai vai bị đưa về home của vai mình; reload gọi `/api/auth/me`; 401 → xoá phiên (incident 7).
- [ ] `generateRows`: first fit Q-01, chỉ Shortlisted, thứ tự nộp, interviewer rồi phòng theo id.
- [ ] `markConflicts`: chỉ đúng dòng so `applicant`; bỏ dòng đó thì test R6 nào đỏ, và test R5 canh dòng nào của `generateRows`; lý do Conflict nêu buổi nào và trùng gì.
- [ ] `unassignedReason`: các lý do; + Assign Slot đi qua `PATCH …/schedule` và `slotProblems`.
- [ ] `confirmProblems` (`server/src/schedule.js:130–142`): 5 loại từ chối (còn nhận đơn; đơn Submitted còn Pending Review; đơn Shortlisted chưa có dòng lịch; Conflict; Unassigned); sau Confirm read-only ở cả client và API.
- [ ] `FOR SHARE` trong `assertNotConfirmed`: kịch bản ghi lọt nếu bỏ; test "R7 setup write queued behind a real Confirm…".
- [ ] Results: Pass/Fail từng đơn, Publish trong transaction, tạo notification; applicant chỉ thấy kết quả khi đã publish (`data/applications.js` ~l.82).
- [ ] Reload giữ phiên (F2) qua `GET /api/auth/me`: chỉ được `docs/api/01-auth.md` và 2 chỗ gọi.
- [ ] Harness: hook `pre-commit` chặn gì, `scripts/pre-commit.test.mjs`, CI; incident 6, 11, 12; entry P4-24127079-33 (Rejected).
