# ClubFlow · Review #204

So sánh với fdc14b4. Các ảnh dùng Chrome và API Express trên PostgreSQL riêng với dữ liệu demo. [Bảng gốc và cách chuẩn bị dữ liệu](204-before.md). C3 mở khung giờ dùng cùng ảnh gốc C3. Ba bước C5 so với form gốc một trang.

## Phạm vi để duyệt

| # | Màn / route | Chủ màn | Thay đổi và lý do | Mức | F | Ảnh trước |
|---|---|---|---|---|---|---|
| 1 | C1 `/` | Anh | Căn thông tin chiến dịch và nút Apply để dễ so sánh các vị trí. | 0 | F1 | [360](./c1-360-before.png) · [768](./c1-768-before.png) · [1280](./c1-1280-before.png) |
| 2 | C2 `/sign-in` | Minh | Dùng form đăng nhập thủ công cho cả mock và Express, bỏ tài khoản điền sẵn. | 0 | F2 | [360](./c2-360-before.png) · [768](./c2-768-before.png) · [1280](./c2-1280-before.png) |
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
| 18 | Header và trang chủ từng vai | Minh | Bố trí link theo vai, Menu thu gọn, nhận diện tài khoản và nhóm thao tác. | 2 | F2 | [Executive](exec-1280-before.png) · [Applicant](applicant-1280-before.png) · [Interviewer](interviewer-1280-before.png) |
| 19 | CSS, components dùng chung | Minh | Chuẩn hóa token, legend, select và minh họa trạng thái rỗng. | 2 | F1–F11 | [Thông báo](notifications-1280-before.png) · [Lịch](list-1280-before.png) |

## Ảnh đối chiếu

| Màn hình | 360 px | 768 px | 1280 px |
|---|---|---|---|
| c1 | [Trước](c1-360-before.png) · [Sau](c1-360-after.png) | [Trước](c1-768-before.png) · [Sau](c1-768-after.png) | [Trước](c1-1280-before.png) · [Sau](c1-1280-after.png) |
| c2 | [Trước](c2-360-before.png) · [Sau](c2-360-after.png) | [Trước](c2-768-before.png) · [Sau](c2-768-after.png) | [Trước](c2-1280-before.png) · [Sau](c2-1280-after.png) |
| exec | [Trước](exec-360-before.png) · [Sau](exec-360-after.png) | [Trước](exec-768-before.png) · [Sau](exec-768-after.png) | [Trước](exec-1280-before.png) · [Sau](exec-1280-after.png) |
| applicant | [Trước](applicant-360-before.png) · [Sau](applicant-360-after.png) | [Trước](applicant-768-before.png) · [Sau](applicant-768-after.png) | [Trước](applicant-1280-before.png) · [Sau](applicant-1280-after.png) |
| interviewer | [Trước](interviewer-360-before.png) · [Sau](interviewer-360-after.png) | [Trước](interviewer-768-before.png) · [Sau](interviewer-768-after.png) | [Trước](interviewer-1280-before.png) · [Sau](interviewer-1280-after.png) |
| c3 | [Trước](c3-360-before.png) · [Sau](c3-360-after.png) | [Trước](c3-768-before.png) · [Sau](c3-768-after.png) | [Trước](c3-1280-before.png) · [Sau](c3-1280-after.png) |
| expanded | [Trước](c3-360-before.png) · [Sau](expanded-360-after.png) | [Trước](c3-768-before.png) · [Sau](expanded-768-after.png) | [Trước](c3-1280-before.png) · [Sau](expanded-1280-after.png) |
| c4 | [Trước](c4-360-before.png) · [Sau](c4-360-after.png) | [Trước](c4-768-before.png) · [Sau](c4-768-after.png) | [Trước](c4-1280-before.png) · [Sau](c4-1280-after.png) |
| c5 | [Trước](c5-360-before.png) · [Sau](c5-360-after.png) | [Trước](c5-768-before.png) · [Sau](c5-768-after.png) | [Trước](c5-1280-before.png) · [Sau](c5-1280-after.png) |
| c5-cv | [Trước](c5-360-before.png) · [Sau](c5-cv-360-after.png) | [Trước](c5-768-before.png) · [Sau](c5-cv-768-after.png) | [Trước](c5-1280-before.png) · [Sau](c5-cv-1280-after.png) |
| c5-times | [Trước](c5-360-before.png) · [Sau](c5-times-360-after.png) | [Trước](c5-768-before.png) · [Sau](c5-times-768-after.png) | [Trước](c5-1280-before.png) · [Sau](c5-times-1280-after.png) |
| c6 | [Trước](c6-360-before.png) · [Sau](c6-360-after.png) | [Trước](c6-768-before.png) · [Sau](c6-768-after.png) | [Trước](c6-1280-before.png) · [Sau](c6-1280-after.png) |
| c7 | [Trước](c7-360-before.png) · [Sau](c7-360-after.png) | [Trước](c7-768-before.png) · [Sau](c7-768-after.png) | [Trước](c7-1280-before.png) · [Sau](c7-1280-after.png) |
| c7-drawer | [Trước](c7-drawer-360-before.png) · [Sau](c7-drawer-360-after.png) | [Trước](c7-drawer-768-before.png) · [Sau](c7-drawer-768-after.png) | [Trước](c7-drawer-1280-before.png) · [Sau](c7-drawer-1280-after.png) |
| c7-pending | [Trước](c7-pending-360-before.png) · [Sau](c7-pending-360-after.png) | [Trước](c7-pending-768-before.png) · [Sau](c7-pending-768-after.png) | [Trước](c7-pending-1280-before.png) · [Sau](c7-pending-1280-after.png) |
| c8 | [Trước](c8-360-before.png) · [Sau](c8-360-after.png) | [Trước](c8-768-before.png) · [Sau](c8-768-after.png) | [Trước](c8-1280-before.png) · [Sau](c8-1280-after.png) |
| c8-conflict | [Trước](c8-conflict-360-before.png) · [Sau](c8-conflict-360-after.png) | [Trước](c8-conflict-768-before.png) · [Sau](c8-conflict-768-after.png) | [Trước](c8-conflict-1280-before.png) · [Sau](c8-conflict-1280-after.png) |
| c9 | [Trước](c9-360-before.png) · [Sau](c9-360-after.png) | [Trước](c9-768-before.png) · [Sau](c9-768-after.png) | [Trước](c9-1280-before.png) · [Sau](c9-1280-after.png) |
| c9-conflict | [Trước](c9-conflict-360-before.png) · [Sau](c9-conflict-360-after.png) | [Trước](c9-conflict-768-before.png) · [Sau](c9-conflict-768-after.png) | [Trước](c9-conflict-1280-before.png) · [Sau](c9-conflict-1280-after.png) |
| list | [Trước](list-360-before.png) · [Sau](list-360-after.png) | [Trước](list-768-before.png) · [Sau](list-768-after.png) | [Trước](list-1280-before.png) · [Sau](list-1280-after.png) |
| c10 | [Trước](c10-360-before.png) · [Sau](c10-360-after.png) | [Trước](c10-768-before.png) · [Sau](c10-768-after.png) | [Trước](c10-1280-before.png) · [Sau](c10-1280-after.png) |
| c11 | [Trước](c11-360-before.png) · [Sau](c11-360-after.png) | [Trước](c11-768-before.png) · [Sau](c11-768-after.png) | [Trước](c11-1280-before.png) · [Sau](c11-1280-after.png) |
| notifications | [Trước](notifications-360-before.png) · [Sau](notifications-360-after.png) | [Trước](notifications-768-before.png) · [Sau](notifications-768-after.png) | [Trước](notifications-1280-before.png) · [Sau](notifications-1280-after.png) |

[Đang tải](notifications-loading.png) · [Mất kết nối](notifications-error.png) · [Sau Retry](notifications-1280-after.png). Chrome trì hoãn rồi chặn request thông báo để kiểm tra lỗi, sau đó cho Retry gọi API thật.

## Kiểm tra lại

- C3 và C4 dùng details và summary. Để trống một trường ở nhóm thứ hai, đóng nhóm rồi gửi. revealFormErrors mở nhóm và đưa focus về ô lỗi. Kiểm tra cả trạng thái khóa sau Confirm.
- C5 giữ các fieldset trong cùng form. Chọn PDF, quay lại rồi đi tiếp để kiểm tra tên file. Next và Back không gửi đơn. Submit tạo một POST cho mỗi lần thử. Lỗi 400 quay về bước tương ứng. Lỗi 409 cho mở đơn cũ.
- C7 ở 1280 px, Page size và Clear filters đều bắt đầu tại y=709 và cao 48 px. So sánh màn có drawer và màn còn chờ duyệt ở cả ba kích thước.
- 69 trạng thái/kích thước sau chỉnh sửa không tràn ngang toàn trang và không phát hiện chữ hiển thị dưới 16 px trong header và main. Bảng dữ liệu có vùng cuộn riêng.
- Kịch bản tự động dùng Chrome và API thật, áp dụng fixture A08 của server/test/confirm.test.js trên DB kiểm thử. Cần diễn tập thủ công trên máy demo. Giữ tag final cho bản đã nộp.

## Sau review #205 · 14/12/2026

- C3 — Mở Close Applications. Nút Confirm close dùng chữ trắng trên nền #b91c1c, kể cả khi còn nút Cancel cạnh bên. Xem ảnh [360](review-confirm-360.png), [768](review-confirm-768.png), [1280](review-confirm-1280.png).
- C2 — Kiểm tra nhập tay trên mock và Express. Student B chỉ có trong dữ liệu của Express. Ảnh đăng nhập ở bảng trên đã được cập nhật.
- C7 — Mở A01 và A13. Ở 768 và 1280 px, nút View nằm trọn trong bảng. Ở 360 px, cuộn ngang trong bảng đến cột Details. Mép phải còn khoảng 9 px. Kiểm tra thêm A01 ở 1024, 1200 và 1440 px.
- C5 — Mở form, điền đến bước 3, dùng cửa sổ Executive đóng nhận đơn rồi gửi. [Sau 409](review-closed-409.png), form giữ PDF, nội dung và khung giờ. [Khi tải lại](review-closed-reload.png), thời gian đóng thực tế thay cho hạn cũ. Thực hiện trên DB thử nghiệm riêng vì không có chức năng mở lại.
