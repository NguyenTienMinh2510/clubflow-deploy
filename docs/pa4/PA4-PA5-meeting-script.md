# PA#4–PA#5 — Kịch bản dẫn họp (Minh)

Chưa chốt lịch họp. Dùng sau khi nhóm nộp PA3 và có prep #58–#60. Ghi quyết định vào [biên bản](PA4-PA5-meeting-prep.md#biên-bản-điền-trong-họp), không ghi đề xuất như quyết định đã được nhóm đồng ý.

## 0. Trước họp

- Mở rubric Classroom, board, contract 01–07 và comment prep của cả ba. Đánh dấu điểm chưa khớp thay vì xem bản draft là đã chốt.
- Chuẩn bị một ví dụ: PA3 chạy 04 rồi mới sang 05; PA4 chạy 05 từ seed riêng. Hỏi ai tạo trạng thái đầu vào và lấy ID mẫu ở đâu.
- Mở sẵn link run CI của G0 ([mục 5](PA4-PA5-meeting-prep.md#5-các-giai-đoạn-nhóm-đi-qua)) và bảng owner [mục 6.4](PA4-PA5-meeting-prep.md#64-ai-chịu-từng-mã-rs). Họp dài 40 phút theo agenda mục 10.

## 1. Mở đầu và nghe prep (10 phút)

> “PA4 yêu cầu API thật theo contract; PA5 yêu cầu bằng chứng cách nhóm kiểm tra. Hôm nay chỉ chốt nền, owner và tiêu chí xong, không tự chia việc trước khi nghe từng người.”

- **Anh:** “C4 sửa windows/phòng thì Publish dùng nguồn nào? File 02 và 03 cần trạng thái ban đầu gì?”
- **Sơn:** “Student B đã có đơn thì ID mới đổi ra sao? C6/C10 đọc ID và trạng thái Confirmed từ đâu? Ai được đọc CV/note?”
- **Minh:** nêu đề xuất schema/seed/auth, ca test lịch lấy từ API và phần CI/evidence chưa có.

## 2. Chốt PA4 (12 phút)

- Hỏi từng owner phần mình cần nhận từ người khác. Chốt DB, thư viện offline, schema/seed, auth/error shape, dữ liệu và giờ demo.
- Đọc từng mã R1–R8/S1–S5 để không sót người chịu trách nhiệm. Nhắc nguyên tắc: contract trước code; với mỗi rule, test HTTP phải đỏ vì đúng lý do rồi mới viết code. Chốt người review và người chạy luồng trên bản tích hợp.
- Chốt hai mốc: khi nào chạy độc lập từng file/check; khi nào chạy C1–C11 và restart mà không reseed.
- Đi qua từng giai đoạn G2–G6: hỏi mỗi người "cổng ra này có đạt được vào ngày đó không?". Ai không kịp thì đổi ngày hoặc chuyển việc ngay trong họp.
- Chốt giờ của các điểm giao G3 (helper test, Shortlist API, Confirm, `assertNotConfirmed`), vì người khác chờ.

## 3. Chốt PA5 và kết thúc (8 phút)

- Hỏi ai giữ formatter/lint/test/CI, ai tổng hợp dossier. Đọc một bằng chứng thật; nếu thiếu thì ghi thiếu, không tô lại lịch sử.
- Nhắc human gates: ai được reset/migrate DB, merge, chốt lịch demo và publish kết quả demo; không dùng dữ liệu sinh viên thật.
- Đọc lại owner, ngày, phụ thuộc và tiêu chí xong. Sau họp Minh cập nhật biên bản, tạo issue triển khai và nhập assignee, milestone, status, target date; không tạo task chưa được chốt.
