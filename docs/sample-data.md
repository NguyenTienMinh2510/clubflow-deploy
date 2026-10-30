# Dữ liệu mẫu chung — ChốtĐơn PA#2

Cả 3 trang **chỉ dùng dữ liệu trong file này**, để số liệu khớp nhau giữa các trang. Dữ liệu lấy từ PA#1 (`docs/pa1/wireframes/Wireframe.html`): cửa hàng, phiên, sản phẩm, giá, hạn mức, mức cay, ngày giờ giữ nguyên.

Bảng đơn hàng là phần mới thêm: PA#1 để bảng trống (“Chưa có đơn”), PA#2 điền 8 đơn mẫu. Ghi điểm này vào *Changed since PA#1*.

Muốn đổi dữ liệu thì báo Minh, sửa file này trước rồi mới sửa trang.

## 1. Cửa hàng và phiên bán (dùng ở cả 3 trang)

| Trường | Giá trị |
|---|---|
| Cửa hàng | Bếp Nhà An (viết tắt trên avatar: HA) |
| Tên phiên bán | Chân gà cuối tuần · Nhận đơn thứ Bảy |
| Mô tả ngắn | Chân gà sốt Thái nhà làm, nhận đơn theo đợt. Chốt số lượng trước khi chuẩn bị để mỗi hộp đều tươi ngon. |
| Hạn nhận đơn | 23/10/2026 · 18:00 (`<input type="datetime-local" value="2026-10-23T18:00">`) |
| Ngày khách nhận hàng | 24/10/2026 (`value="2026-10-24"`) |
| Địa chỉ / điểm hẹn nhận tại shop | Quầy nhận hàng Bếp Nhà An, TP.HCM (địa chỉ demo) |
| Sản phẩm | Chân gà sốt Thái — hộp 500g |
| Giá cơ bản | 49.000đ / hộp |
| Tổng số hộp nhận tối đa | 100 hộp |
| Phương thức xác nhận | Người bán kiểm tra mọi đơn trước khi xác nhận (lựa chọn còn lại: Tự động nếu giá cố định, còn suất và không có yêu cầu đặc biệt) |
| Nhóm tùy chọn | **Mức cay** (chọn một, bắt buộc): Ít cay · Cay vừa · Cay nhiều |
| Link nhận đơn (minh họa) | chotdon.demo/s/chan-ga-cuoi-tuan |

## 2. Tám đơn hàng

**Mục dài để thử bố cục:** tên khách ở đơn CD-0101, địa chỉ và ghi chú của CD-0101 và CD-0105.

| Mã đơn | Khách hàng | SĐT | Nhận hàng | Mức cay × SL | Thành tiền | Ghi chú / yêu cầu riêng |
|---|---|---|---|---|---|---|
| CD-0101 | **Nguyễn Thị Hoàng Phương Thảo Uyên** | 0903 412 785 | Giao: 128/7 Nguyễn Thị Minh Khai, Phường Võ Thị Sáu, Quận 3, TP.HCM | Cay vừa × 3 | 147.000đ | Gọi trước 15 phút, để hàng ở bảo vệ tòa nhà nếu không nghe máy |
| CD-0102 | Trần Minh Khoa | 0918 225 640 | Điểm hẹn của cửa hàng | Ít cay × 2 | 98.000đ | — |
| CD-0103 | Lê Ngọc Hân | 0987 551 203 | Giao: 45 Lê Văn Sỹ, Phường 13, Quận Phú Nhuận | Cay nhiều × 4 | 196.000đ | — |
| CD-0104 | Phạm Quốc Bảo | 0935 778 914 | Điểm hẹn của cửa hàng | Cay vừa × 2 | 98.000đ | — |
| CD-0105 | Võ Thị Mỹ Duyên | 0909 663 128 | Giao: 22 Trần Quang Khải, Phường Tân Định, Quận 1 | Ít cay × 1 | 59.000đ (giá báo lại, gồm 10.000đ hộp sốt me riêng) | **Yêu cầu riêng:** tách riêng nước sốt và thêm một hộp nhỏ sốt me chua ngọt để chấm |
| CD-0106 | Đặng Hoàng Long | 0971 204 336 | Điểm hẹn của cửa hàng | Cay nhiều × 5 | 245.000đ | — |
| CD-0107 | Bùi Thanh Tâm | 0962 418 095 | Giao: 9 Đường số 7, Phường An Khánh, TP. Thủ Đức | Cay vừa × 3 | 147.000đ | Lý do từ chối: địa chỉ ngoài khu vực shop tự giao |
| CD-0108 | Huỳnh Gia Hân | 0947 330 812 | Điểm hẹn của cửa hàng | Ít cay × 2 | 98.000đ | — |

## 3. Trạng thái trên `orders.html` (phiên đang nhận đơn)

| Mã đơn | Trạng thái | Badge | Thanh toán | Badge | Thao tác hiển thị |
|---|---|---|---|---|---|
| CD-0101 | Đã xác nhận | `badge--success` | Đã thanh toán | `badge--success` | Chi tiết |
| CD-0102 | Đã xác nhận | `badge--success` | Đã đặt cọc 50.000đ | `badge--info` | Chi tiết |
| CD-0103 | Đã xác nhận | `badge--success` | Chưa thanh toán | `badge` | Chi tiết |
| CD-0104 | Đã xác nhận | `badge--success` | Đã thanh toán | `badge--success` | Chi tiết |
| CD-0105 | Chờ khách duyệt giá | `badge--warning` | Chưa thanh toán | `badge` | Chi tiết · Gửi nội dung & giá để khách xác nhận |
| CD-0106 | Chờ xác nhận | `badge--warning` | Chưa thanh toán | `badge` | Chi tiết · Xác nhận đơn · Từ chối (trả lại suất) |
| CD-0107 | Từ chối | `badge--danger` | — | — | Chi tiết |
| CD-0108 | Đã xác nhận | `badge--success` | Đã thanh toán | `badge--success` | Chi tiết |

**Số liệu `orders.html`:**

| Ô | Giá trị | Cách tính |
|---|---|---|
| Đã nhận | **19 hộp** — giữ chỗ / tổng hạn mức | Mọi đơn trừ đơn bị từ chối: 3+2+4+2+1+5+2 |
| Còn có thể nhận | **81 hộp** | 100 − 19 |
| Tổng đơn hàng | **7** yêu cầu chưa bị từ chối | 8 − 1 |
| Đã thanh toán | **393.000đ** — 4 / 5 đơn đã xác nhận | 147.000 + 98.000 + 98.000 (thanh toán đủ) + 50.000 (đặt cọc) |
| Chờ xác nhận · Đã xác nhận · Chờ khách duyệt giá | **1 · 5 · 1** | |
| Hạn mức | **19 / 100 hộp · 19%** | |
| Cơ cấu hàng chuẩn bị (chỉ đơn đã xác nhận) | Ít cay **4** · Cay vừa **5** · Cay nhiều **4** (tổng 13) | CD-0102+0108 · CD-0101+0104 · CD-0103 |

Nút **Chốt phiên & xem tổng hợp** vẫn là link sang `summary.html`. Trên PA#1, khi còn đơn chờ thì hệ thống báo và chưa cho chốt; trang tĩnh không kiểm tra được điều này, nên ghi vào *Not wired yet*.

## 4. Trạng thái trên `summary.html` (sau khi chốt phiên)

Trước khi chốt, hai đơn còn chờ đã được xử lý:

- CD-0106: Người bán xác nhận.
- CD-0105: khách đồng ý giá 59.000đ.

Vì vậy trang này có **7 đơn đã xác nhận, 1 đơn bị từ chối**.

| Ô | Giá trị |
|---|---|
| Tổng hộp cần làm | **19 hộp** |
| Đơn đã xác nhận | **7** |
| Đơn bị từ chối | **1** |
| Phân bổ theo tùy chọn (đơn vị: hộp 500g) | Ít cay **5** · Cay vừa **5** · Cay nhiều **9** |
| Tổng tiền đơn đã xác nhận | **941.000đ** |
| Thanh toán | Đã thanh toán 3 đơn (343.000đ) · Đặt cọc 1 đơn (50.000đ) · Chưa thanh toán 3 đơn (CD-0103, CD-0105, CD-0106) |
| Ngày khách nhận | 24/10/2026 |

**Danh sách người nhận hàng** (7 đơn đã xác nhận, cùng thứ tự mã đơn):

| Mã | Người nhận | Giao / điểm nhận | Tùy chọn / yêu cầu | SL · Tiền · Thanh toán |
|---|---|---|---|---|
| CD-0101 | Nguyễn Thị Hoàng Phương Thảo Uyên · 0903 412 785 | Giao: 128/7 Nguyễn Thị Minh Khai, Phường Võ Thị Sáu, Quận 3, TP.HCM | Cay vừa · Gọi trước 15 phút, để hàng ở bảo vệ tòa nhà nếu không nghe máy | 3 · 147.000đ · Đã thanh toán |
| CD-0102 | Trần Minh Khoa · 0918 225 640 | Điểm hẹn của cửa hàng | Ít cay | 2 · 98.000đ · Đã đặt cọc 50.000đ |
| CD-0103 | Lê Ngọc Hân · 0987 551 203 | Giao: 45 Lê Văn Sỹ, Phường 13, Quận Phú Nhuận | Cay nhiều | 4 · 196.000đ · Chưa thanh toán |
| CD-0104 | Phạm Quốc Bảo · 0935 778 914 | Điểm hẹn của cửa hàng | Cay vừa | 2 · 98.000đ · Đã thanh toán |
| CD-0105 | Võ Thị Mỹ Duyên · 0909 663 128 | Giao: 22 Trần Quang Khải, Phường Tân Định, Quận 1 | Ít cay · Tách riêng nước sốt, thêm hộp sốt me | 1 · 59.000đ · Chưa thanh toán |
| CD-0106 | Đặng Hoàng Long · 0971 204 336 | Điểm hẹn của cửa hàng | Cay nhiều | 5 · 245.000đ · Chưa thanh toán |
| CD-0108 | Huỳnh Gia Hân · 0947 330 812 | Điểm hẹn của cửa hàng | Ít cay | 2 · 98.000đ · Đã thanh toán |

**Kiểm tra cộng:**

- Số hộp: 3+2+4+2+1+5+2 = 19 = 5+5+9.
- Tiền: 147+98+196+98+59+245+98 = 941 nghìn = 343 (đã thanh toán) + 98 (đơn đặt cọc, tính đủ giá) + 500 (chưa thanh toán).
