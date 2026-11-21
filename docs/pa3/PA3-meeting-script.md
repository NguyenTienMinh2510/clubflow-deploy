# PA#3 — Kịch bản dẫn họp (Minh)

Dùng cùng `PA3-meeting-prep.md` (Phần 6–8) và `PA3-minh-prep.md`. Mục tiêu: **họp xong ai cũng biết mình làm gì, hạn nào, gọi endpoint của ai, ai review PR và ai cross-check mình.** Thời lượng khoảng 60 phút.

Ngày họp: ____ · Người ghi biên bản: Minh (điền thẳng vào bảng 6.3 của `PA3-meeting-prep.md`).

## 0. Trước họp (Minh, 15 phút)

- [ ] `git fetch --prune` rồi `gh pr list`: Anh và Sơn đã push nhánh prep chưa. Chưa có thì nhắn trước giờ họp.
- [ ] Mở diff từng PR prep (`gh pr diff <số>`), ghi sẵn 2–3 câu hỏi cho mỗi người: endpoint nào trùng hoặc thiếu so với C1–C11, tên trường nào khác của mình.
- [ ] Mở sẵn: rubric (`PA3-rubric-react-front-end.pdf`), bảng Routes và *Product owner decisions* trong `FRONTEND.md`, project board.
- [ ] Mock và app chạy sẵn trên máy (`node mock/server.mjs`, `npm run dev`) để chiếu.

## 1. Mở đầu (5')

Nói:

> Hôm nay mình chốt 4 thứ: phân công, contract của từng người (endpoint, tên trường dùng chung), timeline mới, và ai review ai. Họp xong mình tạo issue luôn.

Tóm tắt rubric trong 1 phút:

- Làm cả luồng **C1–C11**, 3 vai, bằng React; dữ liệu lấy hết từ API.
- Thứ tự bắt buộc, thầy xem `git log`: **contract → mock → màn hình**, mỗi cái một commit riêng.
- Thầy chạy `contract-check` trên mock mới, đi C1–C11 bằng script với 4 tài khoản demo, mở mock ở chế độ `slow`/`error`/`empty`, đo 360/768/1280.
- Khung đã có: `client/`, `mock/` (4 chế độ, đăng nhập), `01-auth.md`. Chiếu nhanh app và log của mock.

## 2. Rule Git mới (5')

Nói:

> Từ giờ không ai push thẳng lên `main`, kể cả Minh. Mỗi issue một nhánh, một PR, một người khác approve rồi mới merge. Cuối kỳ vẫn có cross-check, do người thứ ba làm.

| Người làm | Review PR | Cross-check |
|---|---|---|
| Anh | Sơn | Minh (X3) |
| Sơn | Minh | Anh (X1) |
| Minh | Anh | Sơn (X2) |

- Tên nhánh `<scope>/<số issue>-<mô tả>`; PR ghi `Closes #<số>` và các kiểm tra đã chạy.
- Chỉ merge bằng *Create a merge commit* (GitHub đã khoá các cách khác). Nhánh đã push thì `git merge origin/main`, không force push.
- GitHub free chưa chặn được push thẳng, nên mọi người tự giữ. Có xung đột thì nhắn Minh.
- Hỏi: **Sơn đã đổi email commit sang `24127233@student.hcmus.edu.vn` chưa?** (comment trong issue #24).

## 3. Mỗi người trình bày phần prep (3 × 8')

Thứ tự theo luồng: **Anh → Sơn → Minh**. Mỗi người chiếu PR prep của mình, nói theo 3 ý:

1. Danh sách endpoint: method, path, vai, body chính.
2. Các lỗi: 400 từng trường, 403, 404, 409.
3. Chỗ cần dữ liệu của người khác.

Minh hỏi mỗi người:

- **Anh:** có `Close Applications` không, và ví dụ đó có nằm cuối `02-campaigns.md` không (file 05 cần chiến dịch đã đóng)? Publish lỗi trả `fields` có dạng `positions[1].quota` không? Interviewer, phòng, khung giờ trả ra với tên trường gì?
- **Sơn:** list đơn trả dạng gì khi có phân trang? Đơn của applicant (C6) có chỗ cho `interview` và `result` không? 409 nộp trùng trả đơn cũ ra sao? Interviewer mở CV đơn không được giao → 403?
- **Minh:** trình bày `PA3-minh-prep.md` mục 2–3: 4 endpoint lịch, 4 endpoint kết quả, bảng First-Fit (7 Proposed + 1 Unassigned), cách tạo Conflict thật (dời A02 sang 09:20).

Người khác hỏi lại tối đa 2 câu mỗi phần; việc chưa chốt được thì ghi vào mục 4.

## 4. Chốt quyết định (15')

Đi từng dòng, chốt xong thì điền ngay vào bảng 6.3.

**Đã chốt từ trước (chỉ đọc lại, không bàn lại):** dữ liệu mẫu, chiến dịch mở hay đóng, trạng thái đơn, `BrowserRouter`, CSS thường, Motion, giao diện tiếng Anh.

**Còn phải chốt:**

| # | Việc | Đề xuất |
|---|---|---|
| 1 | Phân công | Như 5.2: Anh C1/C3/C4, Sơn C5/C6/C7/C10, Minh C2/C8/C9/C11 + phần chung |
| 2 | Dạng lỗi | `{"error": {"code", "message", "fields"}}` như `docs/api/README.md` |
| 3 | Tên trường dùng chung | id: `campaignId`, `positionId`, `applicationId`, `interviewerId`, `roomId`, `windowId`; giờ dạng ISO kèm `+07:00`; trạng thái đơn `submitted` / `shortlisted` / `rejected` |
| 4 | Dạng danh sách có phân trang | `{"items": [...], "total", "page", "pageSize"}`; danh sách không phân trang trả mảng |
| 5 | Thư viện form | Không dùng, form tự viết |
| 6 | 7 câu ở `PA3-minh-prep.md` mục 4 | Theo cột đề xuất; câu 6 (gán tay ngoài giờ rảnh của interviewer) cần hỏi product owner nếu cả nhóm không chắc |
| 7 | Câu hỏi product owner | Mỗi người đọc câu của mình; Minh đăng trong ngày, bắt đầu bằng `#WAD24KTPM1` |
| 8 | Motion làm ở đâu | Theo bảng đề xuất dưới đây |

**Đề xuất motion.** Rubric PA#3 không chấm motion, nên không có motion nào bắt buộc. Nếu dùng thì theo rule trong `CLAUDE.md`: `<MotionConfig reducedMotion="user">`, 150–300 ms, ease-out, chỉ opacity/transform; không giấu dữ liệu, không tràn ngang ở 360 px, drawer không che list, vùng bấm vẫn ≥ 44 px.

| Ưu tiên | Chỗ | Motion | Ai làm |
|---|---|---|---|
| 1 | Drawer CV (C7) | Trượt vào cạnh danh sách (`x` + opacity), không che list | Sơn |
| 2 | Dòng đổi trạng thái: Shortlisted, Rejected (C7); Proposed, Conflict, Unassigned (C8) | Badge mới mờ dần vào; dòng vừa đổi sáng nhẹ một lần | Sơn, Minh |
| 3 | Thông báo kết quả (C11) | Thông báo trượt vào và mờ dần | Minh |
| 4 | Skeleton khi loading | Hiện mờ dần, không shimmer lặp | Ai có màn tải dữ liệu |
| 5 | Chuyển màn | Màn mới mờ dần vào, 150 ms | Minh (layout chung) |
| Tuỳ chọn | Mở đầu trang chiến dịch công khai (C1) | Hero hiện dần một lần | Anh |

Thiếu thời gian thì chỉ làm mục 1 và 2. Không làm animation lặp hay trang trí, không thêm thư viện animation thứ hai.

## 5. Timeline mới (10')

Nói:

> Kế hoạch cũ tính họp 19/11 và chốt contract 21/11. Mình họp trễ nên dời. Hạn nộp 30/11 không đổi, nên màn hình vẫn bắt đầu từ 24/11.

Đề xuất (chốt trong họp):

| Mốc | Cũ | Mới (đề xuất) |
|---|---|---|
| Contract mỗi người (PR đã approve) | 21/11 | **CN 22/11, 22:00** |
| Mock (`contract-check` 0 FAIL) | 22/11 | **T2 23/11, 22:00** (cùng ngày hạn IA#5, xong IA#5 trước) |
| M5 đăng nhập + route bảo vệ | 24/11 | 24/11, giữ nguyên |
| Màn hình | 24–27/11 | giữ nguyên |
| Cross-check từng màn | 28/11 | khi màn đó merge xong, muộn nhất 28/11 |
| Sửa lỗi, tài liệu, nộp | 29–30/11 | giữ nguyên, nộp trước 20:00 30/11 |

Nhắc: **trễ mốc nào báo trong ngày**, không đợi đến 28/11.

## 6. Task, người review, kết thúc (5')

- Đọc lại task từng người trong Phần 8 (A1–A6, S1–S6, M1–M9, X1–X3); mỗi người nói "ok" với hạn mới.
- Nhắc mỗi phiên làm với assistant: brief + AI-LOG của mình, commit cùng công việc.
- Đọc lại bảng 6.3 đã điền. Hỏi: còn ai chưa rõ việc ngày mai không?

## 7. Sau họp (Minh, trong ngày)

- [ ] Commit biên bản 6.3 và timeline mới vào `PA3-meeting-prep.md` qua PR.
- [ ] Tạo issue A1–A6, S1–S6, M1–M9, X1–X3 trên board: người làm, hạn mới, người review PR ghi trong mô tả.
- [ ] Đóng issue prep #23–#25 sau khi PR prep của từng người được merge.
- [ ] Đăng câu hỏi product owner.
- [ ] Bắt đầu M1/M2 (`05-schedule.md`, `07-results.md`) từ `PA3-minh-prep.md`.
