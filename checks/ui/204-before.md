## Bước 0 · Đề xuất giao diện #204

Nhờ Minh và Sơn xem ảnh và phản hồi OK hoặc chỉ rõ dòng cần chỉnh trước khi Anh bắt đầu sửa UI. Anh sẽ thực hiện theo từng nhóm chủ màn và báo trước mỗi PR. Chưa có thay đổi mã nguồn trong nhánh bằng chứng.

Ảnh chụp trên fdc14b4, Chrome, backend Express và PostgreSQL seed riêng, chiều cao viewport 900px. Giữ giao diện ClubFlow, nhãn rubric, route, API và phân quyền. Chưa đề xuất thay đổi file chung mức 2. Nếu phát sinh sẽ xin Minh duyệt riêng trước. Không làm mức 3.

| # | Màn / route | Chủ màn | Thay đổi và lý do | Mức | F | Ảnh trước |
|---|---|---|---|---|---|---|
| 1 | C1 `/` | Anh | Căn thông tin chiến dịch và nút Apply để dễ so sánh các vị trí. | 0 | F1 | [360](./c1-360-before.png) · [768](./c1-768-before.png) · [1280](./c1-1280-before.png) |
| 2 | C2 `/sign-in` | Minh | Giữ form ngắn, căn khoảng cách nhãn, ô nhập và thông báo lỗi. | 0 | F2 | [360](./c2-360-before.png) · [768](./c2-768-before.png) · [1280](./c2-1280-before.png) |
| 3 | C3 `/executive/campaign` | Anh | Ghép các trường liên quan thành hai cột, thu gọn nút. Ở 1280px nút Add position rộng 1168px. | 1 | F3 | [360](./c3-360-before.png) · [768](./c3-768-before.png) · [1280](./c3-1280-before.png) |
| 4 | C3 `/executive/campaign` | Anh | Dùng details cho từng Position. Mở mục mới và tất cả mục lỗi, giữ Save as Draft, Preview, Publish Campaign và Close Applications. | 1 | F3 | [360](./c3-360-before.png) · [768](./c3-768-before.png) · [1280](./c3-1280-before.png) |
| 5 | C4 `/executive/interview-setup` | Anh | Gom ngày và slot, xếp Start/End/Remove cùng hàng khi đủ chỗ, chia lưới phòng và vị trí để giảm cuộn. | 1 | F4 | [360](./c4-360-before.png) · [768](./c4-768-before.png) · [1280](./c4-1280-before.png) |
| 6 | C4 `/executive/interview-setup` | Anh | Nhóm interviewer và availability, cho thu gọn từng người. Mở đúng nhóm lỗi, giữ một lần Save và các khóa hiện tại. | 1 | F4 | [360](./c4-360-before.png) · [768](./c4-768-before.png) · [1280](./c4-1280-before.png) |
| 7 | C5 `/applicant/apply?campaignId=sab-2026&positionId=p-content` | Sơn | Ba bước trong một form cố định (thông tin → CV và động lực → lịch và tóm tắt). Giữ file, lỗi từng ô, focus, 400, 409. Next/Back không gửi request. Chỉ Submit application tạo đơn. | 1 | F5 | [360](./c5-360-before.png) · [768](./c5-768-before.png) · [1280](./c5-1280-before.png) |
| 8 | C6 `/applicant/applications` | Sơn | Căn trạng thái và nút xem từng đơn, giữ A01 và A02 riêng. | 0 | F6 | [360](./c6-360-before.png) · [768](./c6-768-before.png) · [1280](./c6-1280-before.png) |
| 9 | C7 `/executive/applications` | Sơn | Chia hai nhóm lọc và căn Clear filters với Page size. Nút hiện cao hơn ô 28px ở 1280px. | 1 | F7 | [360](./c7-360-before.png) · [768](./c7-768-before.png) · [1280](./c7-1280-before.png) |
| 10 | C7 `/executive/applications?campaignId=sab-2026&applicationId=A01` | Sơn | Thu gọn thao tác CV và note trong drawer, giữ danh sách và bộ lọc URL. | 0 | F7 | [360](./c7-drawer-360-before.png) · [768](./c7-drawer-768-before.png) · [1280](./c7-drawer-1280-before.png) |
| 11 | C7 `/executive/applications?campaignId=sab-2026&applicationId=A13` | Sơn | Căn hàng nút quyết định khi đơn còn chờ duyệt. | 0 | F7 | [360](./c7-pending-360-before.png) · [768](./c7-pending-768-before.png) · [1280](./c7-pending-1280-before.png) |
| 12 | C8 `/executive/schedule` | Minh | Căn nhóm thao tác lịch và hàng Edit để dễ quét bảng. | 0 | F8 | [360](./c8-360-before.png) · [768](./c8-768-before.png) · [1280](./c8-1280-before.png) |
| 13 | C8 `/executive/schedule` | Minh | Tăng khoảng cách giữa trạng thái và lý do Conflict, Unassigned, giữ chi tiết từng buổi. | 0 | F8 | [360](./c8-conflict-360-before.png) · [768](./c8-conflict-768-before.png) · [1280](./c8-conflict-1280-before.png) |
| 14 | C9 `/executive/schedule/confirm` | Minh | Phân cấp tóm tắt và nút Approve & Confirm Schedule. | 0 | F9 | [360](./c9-360-before.png) · [768](./c9-768-before.png) · [1280](./c9-1280-before.png) |
| 15 | C9 `/executive/schedule/confirm` | Minh | Tách rõ lý do chưa thể xác nhận khỏi bảng tổng hợp. | 0 | F9 | [360](./c9-conflict-360-before.png) · [768](./c9-conflict-768-before.png) · [1280](./c9-conflict-1280-before.png) |
| 16 | C10 `/interviewer/interviews/I-A01` | Sơn | Thu gọn Recommendation và Submit Assessment, giữ nhóm điểm tùy chọn. | 0 | F10 | [360](./c10-360-before.png) · [768](./c10-768-before.png) · [1280](./c10-1280-before.png) |
| 17 | C11 `/executive/results` | Minh | Căn trạng thái, lựa chọn từng đơn và Publish Results để tránh nhầm dòng. | 0 | F11 | [360](./c11-360-before.png) · [768](./c11-768-before.png) · [1280](./c11-1280-before.png) |

**Phương án dự phòng cần duyệt cùng bảng** — nếu C3/C4 không thể mở đúng trường lỗi thì giữ nhóm mở. Nếu C5 không đáp ứng rubric hoặc nhóm không chọn chia bước thì hiển thị ba fieldset cùng trang. Không thay đổi dữ liệu bắt buộc hay thêm lưu nháp đơn ứng tuyển.

**Đo lại sau khi sửa** — cùng viewport và cùng trạng thái dữ liệu. Mục tiêu tại 1280px là C3 giảm 25%, C4 giảm 20% ở trạng thái mở mặc định. Đo thêm khi mở hết. C7 căn chênh lệch về 0px. C5 kiểm tra riêng từng bước và số request. Bản demo chính thức giữ tag final theo PA6.

### Chiều cao trang trước khi sửa (px)

| Màn | 360 | 768 | 1280 |
|---|---:|---:|---:|
| c1 | 2488 | 1657 | 1189 |
| c2 | 900 | 900 | 900 |
| c3 | 4588 | 4236 | 4212 |
| c4 | 7251 | 5489 | 5417 |
| c5 | 3111 | 2101 | 1939 |
| c6 | 920 | 900 | 900 |
| c7 | 3643 | 2625 | 2127 |
| c7-drawer | 5489 | 4279 | 2661 |
| c7-pending | 5651 | 4409 | 2839 |
| c8 | 2122 | 1692 | 1340 |
| c8-conflict | 2497 | 2067 | 1804 |
| c9 | 1511 | 1241 | 1073 |
| c9-conflict | 1886 | 1712 | 1465 |
| c10 | 2115 | 1445 | 1293 |
| c11 | 1731 | 1189 | 1189 |

### Dữ liệu đối chiếu

- C1–C7 dùng seed SAB, C5 dùng studentB, C6 dùng studentA, C7 có hai đơn mẫu A01 và A13 ở hai trạng thái. Các màn quản trị dùng executive.
- C8/C9 có xung đột dùng Generate ngày 07/11/2026, 09:00–12:00, 20 phút. Theo server/test/schedule.test.js, đặt A01 và A02 lúc 09:00 với interviewer Content và Comms, phòng B và C. Có 5 Conflict, 2 Proposed và 1 Unassigned.
- C8/C9 đủ điều kiện dùng fixture readyToConfirm của server/test/confirm.test.js trên DB riêng (SQL đóng đơn, chuyển A08/A12/A13 sang rejected), sau đó Generate lại qua API, 7 Proposed. Confirm qua API để chụp C10 với int-content và C11 trước công bố. Đây là dữ liệu chuẩn bị ảnh, chưa phải lần chạy 14 bước demo.
- 45 ảnh PNG, không phát hiện tràn ngang toàn trang. Kiểm thử chức năng, bốn chế độ mock và ảnh sau thuộc các PR triển khai tiếp theo.
