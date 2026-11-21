# PA#3 — Phần của Minh mang tới họp

Bản nháp để bàn trong họp, **chưa phải contract**. Chốt xong mới viết thành `docs/api/05-schedule.md` (M1) và `docs/api/07-results.md` (M2), tiếng Anh, có ví dụ `http`.

Nguồn: rubric PA#3 (C8, C9, C11, mục mock), `FRONTEND.md` → *Product owner decisions* (Q-01 First-Fit, Q4/Q5/Q7 kết quả, Q-05 thông báo), dữ liệu `mock/data/`.

## 1. Đã xong (M0)

- Khung `client/` (Vite + React Router), `mock/server.mjs` (4 chế độ, đăng nhập, log mỗi request), contract `01-auth.md`, `docs/api/README.md` (base path, header, dạng lỗi, status code).
- Rule Git mới (21/11): mỗi issue một nhánh + PR, 1 người khác approve; cross-check X1–X3 vẫn giữ. Chi tiết: `README.md` mục 6.

## 2. Lịch phỏng vấn — `05-schedule.md` (C8, C9)

Một chiến dịch nên chỉ có **một** lịch, không cần id.

| Method | Path | Vai | Làm gì | Lỗi |
|---|---|---|---|---|
| `GET` | `/api/schedule` | executive | Lịch hiện tại: `status` (`none` / `draft` / `confirmed`), tham số đã dùng, `rows[]` | — |
| `POST` | `/api/schedule/generate` | executive | Tạo nháp First-Fit từ `{date, windowStart, windowEnd, slotMinutes}`; ghi đè nháp cũ | `400` từng trường (giờ kết thúc trước giờ bắt đầu, `slotMinutes` ∉ 15/20/30); `409` chiến dịch còn nhận đơn hoặc lịch đã Confirmed |
| `PUT` | `/api/schedule/rows` | executive | **Save Changes**: gửi mọi dòng `{applicationId, start, interviewerId, roomId}`, server tính lại trạng thái từng dòng và trả lịch mới | `400` (giờ ngoài khung, interviewer không phụ trách vị trí đó…); `409` đã Confirmed |
| `POST` | `/api/schedule/confirm` | executive | **Approve & Confirm Schedule** → `status: confirmed` | `409` còn dòng Unassigned/Conflict, `message` nêu tên từng đơn (vd. "A08 is Unassigned; A02 overlaps A01") |

Một dòng (`row`):

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `applicationId` | string | `A01` |
| `applicantName`, `positionTitle` | string | để hiện bảng, khỏi gọi thêm API |
| `status` | string | `proposed`, `unassigned`, `conflict` |
| `start`, `end` | string \| null | ISO, giờ Việt Nam; `null` khi Unassigned |
| `interviewerId`, `roomId` | string \| null | |
| `reason` | string \| null | Unassigned: lý do; Conflict: trùng với gì (đơn nào, giờ nào, người/phòng nào) |

Số Proposed/Conflict/Unassigned và bảng tóm tắt C9: front end **đếm từ `rows`**, không có trường đếm riêng.

### Nháp First-Fit với dữ liệu mock hiện tại

Đơn Shortlisted theo thứ tự nộp; khung 20 phút từ 09:00; interviewer và phòng theo thứ tự cố định (Room A → B → C):

| Đơn | Vị trí | Kết quả |
|---|---|---|
| A03 | Content | Proposed 09:00, `int-content`, Room A |
| A04 | Events | Proposed 09:00, `int-events`, Room B |
| A05 | Comms | Proposed 09:00, `int-comms`, Room C |
| A06 | Events | Proposed 09:20, `int-events`, Room A |
| A01 | Content | Proposed 09:20, `int-content`, Room B |
| A02 | Comms | Proposed 09:40, `int-comms`, Room A (09:20 trùng A01 của chính Student A) |
| A07 | Content | Proposed 09:40, `int-content`, Room B |
| A08 | Events | **Unassigned**: chỉ rảnh 11:00–12:00, `int-events` chỉ rảnh tới 11:00 |

Tạo nháp đúng First-Fit thì ra 7 Proposed + 1 Unassigned + **0 Conflict**. Rubric yêu cầu mock cho thấy được dòng Conflict, nên đề xuất: ví dụ trong contract **dời A02 sang 09:20 rồi Save Changes** → A02 thành Conflict "overlaps A01 (Nguyễn Hoài An, 09:20–09:40)". Đây là trùng giờ thật, đúng *Fix these*. Rubric cho mock trả lời cố định từ `mock/data/`, nên mock không cần tự chạy thuật toán.

### Chuỗi ví dụ cho `contract-check` (chạy trên mock mới)

1. `POST generate` khi chiến dịch còn mở → `409`. **Cần Anh:** `02-campaigns.md` có ví dụ Close Applications chạy trước file 05, nếu không thì bước 2 không chạy được.
2. `POST generate` → `201`, 7 Proposed + 1 Unassigned.
3. `PUT rows` dời A02 sang 09:20 → `200`, A02 Conflict.
4. `POST confirm` → `409`, nêu A08 và A02.
5. `PUT rows` trả A02 về 09:40, gán A08 tay vào 11:00 với `int-events`, Room A → `200`, hết Conflict/Unassigned (xem câu 6 ở mục 4).
6. `POST confirm` → `200`, `confirmed`.
7. `PUT rows` / `POST generate` → `409` (đã chốt, chỉ đọc).

## 3. Kết quả và thông báo — `07-results.md` (C11)

| Method | Path | Vai | Làm gì | Lỗi |
|---|---|---|---|---|
| `GET` | `/api/results` | executive | Mỗi đơn Shortlisted một dòng: `decision` (`pass` / `fail` / `null`), `hasAssessment`, `published` | — |
| `PUT` | `/api/results/{applicationId}` | executive | Ghi `{decision: "pass" \| "fail"}` cho **đúng đơn đó** | `400` giá trị sai; `404` đơn không Shortlisted; `409` lịch chưa Confirmed hoặc đã công bố |
| `POST` | `/api/results/publish` | executive | Công bố **một lần cho cả chiến dịch**, tạo thông báo cho từng applicant | `409` còn đơn chưa có Pass/Fail, `message` nêu tên |
| `GET` | `/api/notifications` | applicant | Thông báo của mình: `{id, applicationId, message, createdAt}` | — |

- Thiếu đánh giá không chặn ghi Pass/Fail hay công bố (Q4, Q5, Q7); màn hiện cảnh báo từ `hasAssessment`.
- Bỏ qua "đánh dấu đã đọc" thông báo: rubric không yêu cầu.

## 4. Cần chốt với Anh và Sơn trong họp

| # | Câu hỏi | Ai | Đề xuất |
|---|---|---|---|
| 1 | Close Applications có ví dụ trong `02-campaigns.md` để file 05 chạy được | Anh | Có, đặt cuối file 02 |
| 2 | Interviewer, phòng, giờ rảnh đọc từ đâu khi tạo lịch | Anh | Từ dữ liệu của `03-interview-setup.md`; tên trường `interviewerId`, `roomId` dùng chung |
| 3 | Đơn của tôi (C6) có giờ/phòng khi lịch Confirmed và `result` khi đã công bố | Sơn | Thêm `interview` (`null` đến khi Confirmed) và `result` (`null` đến khi công bố) vào đơn trong `04-applications.md` |
| 4 | Buổi được gán của interviewer (C10) lấy từ lịch đã Confirmed | Sơn | `06-assessments.md` chỉ trả buổi khi `status: confirmed` |
| 5 | `hasAssessment` ở `GET /api/results` | Sơn | Mock đọc từ đánh giá do `06-assessments.md` tạo |
| 6 | Edit / + Assign Slot có được đặt giờ ngoài khung applicant đã chọn, hoặc ngoài giờ rảnh của interviewer không | cả nhóm | Ngoài khung của applicant: không (`400`), vì applicant chỉ rảnh các khung đã chọn. Ngoài giờ rảnh của interviewer: được, vì Executive gán tay là đã hỏi interviewer; nếu không cho thì A08 không bao giờ hết Unassigned và C9 không chốt được |
| 7 | Xuất bảng lịch: endpoint CSV riêng hay front end tự tạo CSV từ `GET /api/schedule` | cả nhóm | Front end tự tạo, đỡ một endpoint; nếu Sơn làm endpoint CSV cho C7 thì thống nhất một cách |

## 5. Việc chung khi điều phối

- Lịch trong `PA3-meeting-prep.md` Phần 7 tính họp ngày 19/11. Họp muộn hơn thì dời hạn chốt contract (21/11) và mock (22/11) tương ứng, chốt ngay trong họp.
- Sau họp: tạo issue cho từng task Phần 8, gán người review PR (Sơn → Anh, Minh → Sơn, Anh → Minh) và người cross-check (X1–X3).
- M5 (đăng nhập, route bảo vệ) làm sớm nhất, vì màn của cả nhóm cần nó.
