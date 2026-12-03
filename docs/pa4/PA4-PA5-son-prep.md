# PA#4–PA#5 — Phần Sơn mang tới họp

Nội dung để dán vào [#59](https://github.com/NguyenTienMinh2510/clubflow/issues/59), hạn **01/12, 22:00**. Mọi mục là **đề xuất**, chỉ thành quyết định khi ghi vào biên bản. Đây là prep: chưa viết backend, schema, test hay sửa contract. Việc chi tiết S-0…S-11 ở [mục 6.2 bản chung](PA4-PA5-meeting-prep.md#62-nguyễn-trường-sơn--04-applications-06-assessments-r2r4-r8-assessment-s4-s5).

## 1. Route, rule và phụ thuộc

| Resource | Route (đúng như `docs/api/04`, `06`) | Rule / lỗ |
|---|---|---|
| 04 | `POST /api/applications` (multipart), `GET /api/applications` (applicant: đơn của mình; executive: lọc/sort/phân trang), `GET /api/applications/:id`, `GET /api/applications/:id/cv`, `GET /api/applications/statistics`, `GET /api/applications/export.csv`, `PATCH /api/applications/:id/note`, `PATCH /api/applications/:id/screening` | R2, R3, R4, S1 (lọc/sort), S4, S5, R7 (gọi `assertNotConfirmed` ở note/screening) |
| 06 | `GET /api/interviews`, `GET /api/interviews/:id`, `GET /api/interviews/:id/assessment`, `POST /api/interviews/:id/assessment` | R8 (assessment), S4 |

Phụ thuộc:

- **Từ Minh:** helper test (`startTestServer`, `login`) trưa 02/12; bảng campaign/position/slot có seed (R2 cần window IDs); `assertNotConfirmed` và trạng thái Confirmed từ 05 (03/12) cho R7, R8, S4; ID interview chuẩn.
- **Từ Anh:** cột `campaigns`/`positions`/windows (A-0) để kiểm availability và campaign đóng.
- **Cho người khác:** Shortlist/Reject (04) trước 03/12 vì R5 của Minh chỉ xếp đơn Shortlisted.

## 2. Cột dữ liệu đề xuất cho schema (S-0)

- `applications`: `id`, `campaign_id`, `applicant_id`, `position_id`, `email`, `phone`, `statement`, `window_ids` (bảng nối `application_windows`, không để mảng JSON), `status` (`submitted | shortlisted | rejected`), `reject_reason` (public, nullable), `private_note` (nội bộ, mặc định rỗng), `submitted_at`, `cv_file_name` (tên gốc để hiển thị), `cv_stored_name` (tên server tạo), `cv_size_bytes`. `UNIQUE (applicant_id, position_id)` cho R3.
- `assessments`: `id`, `interview_id` (`UNIQUE`), `application_id`, `interviewer_id`, `comment`, `score_fit`, `score_communication`, `score_motivation` (nullable, `CHECK 1..5`), `recommendation` (`pass | fail`, nullable), `submitted_at`.
- Hồ sơ ứng viên (họ tên, MSSV, khoa) lấy từ bảng `users`, không lưu lại trong `applications`.

## 3. Ca test đề xuất (tên bắt đầu bằng mã) và trạng thái cần tạo

| Mã | Tên test | Trạng thái cần |
|---|---|---|
| R2 | `R2 a CV that is not a PDF is refused and nothing is stored` | seed gốc; đọc lại danh sách, số đơn không đổi |
| R2 | `R2 a CV over 5 MB is refused …` | như trên |
| R2 | `R2 a statement over 300 words is refused …` | như trên |
| R2 | `R2 availability outside the club slots is refused …` | như trên |
| R2 | `R2 applying to a closed campaign returns 409 …` | đóng campaign bằng API 02 trước |
| R3 | `R3 second application for the same position returns 409` | studentA đã có A01 (body nêu A01) |
| R3 | `R3 another position in the same campaign is allowed` | studentA nộp `p-events` |
| R4 | `R4 shortlisting A01 leaves A02 unchanged` | A01, A02 `shortlisted`/`submitted` |
| R4 | `R4 the internal note stays on A01` | A01 có private note trong seed |
| S1 | `S1 a search of ' OR '1'='1 returns no extra applications`, `S1 an unknown sort is refused with 400` | seed gốc |
| S4 | `S4 studentB cannot read A01, its CV or the list of others`; `S4 int-comms cannot read A01, its CV or submit its assessment`; `S4 studentA cannot shortlist, edit the schedule, confirm or record results`; `S4 no token opens a CV`; `S4 no note string appears in studentA / int-content / int-comms GET responses before and after Confirm and after assessment` | seed + Confirmed (từ 05) |
| S5 | `S5 a PDF of 5 MB plus one byte is refused`; `S5 an HTML file named cv.pdf is refused`; `S5 a real PDF named ../../index.js is stored under a server name` | kiểm file nằm trong `UPLOAD_DIR`, GET CV trả `application/pdf` |
| R8 | `R8 only the assigned interviewer submits an assessment`; `R8 an assessment is accepted once`; `R8 no assessment before the schedule is confirmed` | cần Confirm của Minh |

Mỗi test có một request hợp lệ trong cùng ca để không đỏ chỉ vì route chưa có (404).

## 4. Bằng chứng PA5 và những gì còn thiếu

Có (tìm được trong repo, không bịa thêm):

- AI log PA2, PA3 của Sơn (`ai-log/pa2`, `ai-log/pa3`) và brief PA3, đủ entry, có mục Rejected/corrections ghi lỗi harness/assertion thật (ví dụ entry P3-24127233-29: assertion đọc sai `application.result.decision` vì contract 04 định nghĩa `result` là chuỗi pass/fail, sửa chỉ assertion).
- Runner kiểm thử C10 (8 nhóm) và `tools/contract-check` đã chạy ở PA3, kết quả ghi trong log. Đây là kiểm tra thủ công/script cục bộ, **không phải CI**.

Thiếu:

- Chưa có CI, formatter, `npm test` của server. Chưa có run đỏ → xanh nào thuộc phần của Sơn.
- Chưa xác minh "sự cố" nào của Sơn đã có commit sửa trùng với check bắt được; cần rà `git log` và AI log PA3 trước khi đưa vào Self-review (≥3 sự cố của cả nhóm, ≥1 do gate tự động bắt).
- Chưa có việc ghi `Tool: none`. Đề xuất Sơn tự viết assertion của test `R3` và `S5` rồi ghi `Tool: none`, chỉ ghi nếu thật sự làm.

## 5. Câu hỏi cần nhóm chốt

1. **ID đơn sau `studentB`:** seed gốc có A01–A12 (A13 là đơn p-events của studentA tạo ở ví dụ 11). Nếu studentB có đơn sẵn là A13 thì ví dụ 11 thành A14. Chốt: studentB là tài khoản mới hay đổi từ một ứng viên `u-s-*` có sẵn? Nếu đổi tên thì ID không tăng.
2. **Private note A01:** seed hiện để `note` rỗng, ví dụ 23 mới ghi `Check portfolio examples at interview.`. S4 cần note có sẵn từ seed. Đề xuất seed A01 có đúng chuỗi đó (viết vào `BACKEND.md`, và ví dụ 23 ghi đè bằng chuỗi khác để test thấy khác biệt). Chốt chuỗi.
3. **ID interview chuẩn:** `06` đang dùng `I-A01` (int-content) và `I-A02` (int-comms) từ bảng 05. Seed PA4 có tạo sẵn interview không, hay chỉ có sau Confirm ở file 05 chạy trước? R8 và S4 phụ thuộc chỗ này.
4. **Đồng hồ:** `06` dùng mock clock (trước Confirm 2026-10-20, sau Confirm 2026-11-07T12:00). Server thật dùng `APP_TODAY` thế nào để assessment "sau giờ kết thúc" test được?
5. **Lưu CV:** `UPLOAD_DIR` trên đĩa (như đề xuất) hay cột `bytea`? Ảnh hưởng zip nộp (không chứa CV đã upload) và restart.
6. **Phân vùng S4:** mỗi owner tự rà quyền ở route của mình, Sơn viết ma trận chung. Chốt hạn Sơn cần Confirm của Minh (đề xuất 03/12).

## 6. Cập nhật sau prep — 03/12/2026 (P1, PR #88)

Mục 1–5 phía trên giữ nguyên bản prep tại `66db0da` ngày 30/11; không phải trạng thái backend hiện tại. Phần này đối chiếu phản hồi Minh tại review `6117790824` và `origin/main` ở `ec54776`, không triển khai hay đóng #103–#114.

### Phản hồi reviewer và phân biệt thời điểm

- **R4/private note:** ở thời điểm prep, mock seed A01 có note rỗng; điều kiện “A01 có private note trong seed” ở bảng test là đề xuất phụ thuộc câu hỏi 2, chưa phải sự thật đã có. Sau đó `server/src/seed.js` (M-1 #115, PR #133) đã thêm `Check portfolio examples at interview.` cho A01. Không sửa seed hay viết test R4 trong PR này.
- **Sort validation:** tên test `S1 an unknown sort is refused with 400` vẫn là yêu cầu dự kiến. Contract 04 liệt kê `sortBy`/`sortOrder` hợp lệ nhưng chưa ghi rõ phản hồi khi giá trị lạ; phải làm rõ và ghi `## Changes` ở S-1 #104 trước test/code S-7 #110. PR prep không đổi contract, không tuyên bố ca này đã pass.
- **Email commit:** giữ nguyên email và SHA của commit đã push `66db0da`. Preflight P1 đọc cấu hình hiệu lực `Nguyen Truong Son <24127233@student.hcmus.edu.vn>`; dùng cấu hình này cho commit mới, không sửa lịch sử.
- **Model attribution:** Prompt 1/entry P4-24127233-01 chỉ lưu Claude Code, không có bằng chứng tên model cụ thể. Không đoán hoặc sửa entry cũ; phần đính chính có ngày trong AI log ghi rõ thiếu thông tin. Phiên Phase 0/P1 dùng Codex; exact served model identifier không được cung cấp.

### Quyết định và bằng chứng xuất hiện sau prep

- Mục 10 của `PA4-PA5-meeting-prep.md` đã chốt PostgreSQL 17/pg, Express/JWT/bcryptjs/multer, node:test tuần tự, Prettier/oxlint và ownership. Đây là nguồn quyết định thay cho các câu hỏi/đề xuất ban đầu; README/CLAUDE còn nhãn mốc PA3 cũ không phủ nhận biên bản này.
- M-1/M-2/M-3 có file trên main: schema/seed/helper, formatter/CI, auth. StudentB là `u-studentb`, có A13; đơn mới của studentA cần được đối chiếu sang A14 ở #104. Schema dùng `rejection_reason`, `note`, `cv_path`; applicationId của assessment suy ra qua interview. Đây là các điểm S-0 #103 phải xác nhận với Minh, không phải xác nhận schema đã nghiệm thu.
- Seed lịch là `none`, chưa có interviews. Canonical ID là `I-<applicationId>` trong data schedule; Confirm/helper có trên main sau #138/#139 nhưng #118/#119 còn mở. Chữ ký thật là `assertNotConfirmed(db, campaignId)` trong transaction. Route 04/06 chưa có trên main.
- Server dùng `config.appToday`; không giả định Confirm tự đổi clock như mock. Chuẩn bị trạng thái độc lập cho contract 06, thời gian assessment và quyền CV vẫn thuộc #104/#111. Upload dùng UPLOAD_DIR theo quyết định; triển khai an toàn vẫn là #107/#109.
- Phase 0 xác minh Actions có 60 run, bắt đầu 01/12 (run 46568310707, commit `000b6bd`), chưa có run PA3; format/lint/test server và format/lint/build client đã có. Hai run đỏ 46800747224/46800833343 thuộc R1 RED-only #136; #140 mang test history và CI xanh. Không gọi RED do thiếu route là lỗi assistant đã được validation test bắt; không merge checkpoint đỏ độc lập.
- Evidence thật của Sơn: `brief/pa3/evidence/p9-s6/before-fix.json` và fix `4b92361` cho numeric input C10; entry P3-24127233-29 ghi lỗi assertion `application.result.decision` là lỗi harness. Đây là bằng chứng PA3, không phải code PA4 mới. Chưa có Tool: none PA4 của Sơn; không biến đề xuất tự viết assertion thành việc đã làm.

Prep #59 đã đóng sau comment của Sơn và xác nhận họp của Minh. BACKEND.md, hồ sơ final/checks và phần HARNESS của Sơn còn thiếu trên main ở snapshot này. Việc tiếp theo được xử lý bằng issue/PR riêng; P1 chỉ bảo toàn prep và làm rõ review. Sau push cần CI của HEAD mới và Minh review lại; approval cũ tại `66db0da` không được coi là approval cho phần cập nhật local.
