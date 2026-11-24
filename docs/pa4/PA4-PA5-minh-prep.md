# PA#4–PA#5 — Phần Minh mang tới họp

Phần chuẩn bị cho [#60](https://github.com/NguyenTienMinh2510/clubflow/issues/60). Các mục dưới đây là **đề xuất**; chưa triển khai backend hay xác nhận gate nào đã chạy. Việc chi tiết của Minh theo mã M-0…M-10 ở [mục 6.3 bản chung](PA4-PA5-meeting-prep.md#63-nguyễn-tiến-minh--nền-chung-01-auth-05-schedule-07-results-r5r7-r8-results-s1s3-harness).

## 0. Việc trước 30/11 (G0)

- Mở PR riêng thêm `.github/workflows/gates.yml` chạy `npm ci`, `npm run lint`, `npm run build` trong `client/`. Không đụng code client, Anh review.
- Lưu link run đầu tiên. Nếu đỏ thật thì giữ, sửa bằng commit mới và ghi vào AI log.
- Formatter để sau khi nộp PA3, khi không còn PR PA3 mở.

## 1. Nền Express/DB/seed/auth

- Đề xuất Node 22 + Express + PostgreSQL 17, truy vấn tham số hóa, hash bằng `crypto.scrypt` hoặc `bcryptjs` sau khi chốt thư viện. Giữ cùng API prefix và error shape; không deviate khỏi contract khi chưa sửa tài liệu.
- Chốt một owner schema/seed; mô hình cần user/role, campaign/position/setup, applications/CV, schedule/interviews, assessments, results/notifications. Chốt unique theo ứng viên + vị trí trong chiến dịch, một interview mỗi đơn và một assessment mỗi interview. Quyết định cách ghi nhiều thay đổi cùng nhau cho Confirm và Publish kết quả để không lưu dở.
- Seed chạy lặp lại: Student A có A01/A02, Student B có một đơn, A01 có private note, accounts theo rubric. Chốt giờ demo qua biến môi trường, `DATABASE_URL`, `JWT_SECRET`, `PORT`, `UPLOAD_DIR`; chỉ có `CORS_ORIGIN` nếu nhóm thực sự cần CORS.

## 2. Lịch, kết quả và ca kiểm tra mang tới họp

| Rule | Ca kiểm tra đề xuất | Điểm giao |
|---|---|---|
| R5 | Chỉ xếp Shortlisted, đúng window/interviewer/phòng đã chọn và duration; A08 thiếu availability thì Unassigned có lý do; không xếp trùng người. | Anh: 03 và `roomIds`; Sơn: 04 và window IDs. |
| R6 | Sửa A01/A02 trùng giờ thì cả hai Conflict; kiểm tra riêng trùng interviewer/phòng; sửa hợp lệ thì hết Conflict. | C8 đọc lại toàn bộ draft sau save. |
| R7 | Chặn Confirm khi còn nhận đơn, Pending Review, Shortlisted thiếu row hoặc còn Conflict/Unassigned; sau Confirm thử đọc lại và kiểm tra các update bị khóa. | 05 là nguồn trạng thái Confirmed cho 04/06. |
| R8 | Assessment theo đúng interviewer; Executive ghi riêng Pass/Fail từng đơn và publish; Applicant chỉ thấy kết quả và notification của mình. | Sơn nhận phần assessment 06; Minh nhận 07. |
| S1–S3 | Dùng dữ liệu query qua tham số hóa và allowlist; không chạy nếu thiếu secret; origin ngoài cấu hình không nhận quyền CORS. | Các owner route tự rà truy vấn; Minh gom test/kiểm tra chung. |

Đề xuất cho file 05: từ seed mới, bổ sung ca tạo/duyệt đơn cần thiết rồi Close, Generate, sửa, Confirm. File 07 tự dựng lịch/assessment cần cho ca publish nếu seed chưa có. Không coi danh sách ID hiện tại là cố định trước khi chốt Student B và chạy lại từng file.

## 3. Checklist bằng chứng PA5

- Tìm commit của rules và các thay đổi; mỗi dòng timeline có nguồn lý do.
- Tìm sự cố PA2/PA3 có check bắt và commit sửa thật. Ứng viên cần đối chiếu: đổi vai sau sign-out ở PR #55; chỉ đưa vào dossier sau khi xác nhận mối liên hệ với AI log và bằng chứng review/retest.
- Chốt ai xác minh lệnh formatter/lint/test hiện có, ai thêm gate thiếu và lưu run đỏ → xanh. Không ghi là đã có CI nếu chưa tìm thấy run.
- Chốt ai giữ quyền các bước khó hoàn tác; ghi người thực hiện và nơi có bằng chứng để dùng trong Human gates.
