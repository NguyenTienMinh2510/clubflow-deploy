## 1. Team
Thành viên 1: Phạm Nhựt Anh - 24127014
Thành viên 2: Nguyễn Tiến Minh - 24127079
Thành viên 3: Nguyễn Trường Sơn - 24127233

## 2. The Problem
Nhiều người bán nhỏ ở Việt Nam bán bánh đặt trước, đồ ăn homemade hay hải sản theo từng đợt, và nhận đơn qua bình luận, tin nhắn hoặc livestream trên Facebook, TikTok, Zalo. Mỗi đơn kèm kích thước, hương vị, lời nhắn hay yêu cầu riêng nằm rải rác trong nhiều tin nhắn. Vì vậy người bán dễ ghi sai, dễ nhận quá số lượng một mẻ làm được, và tốn nhiều thời gian cộng lại xem phải chuẩn bị bao nhiêu. Về phía người mua, họ không biết đơn của mình đã được nhận hay chưa, còn ai chưa theo dõi cửa hàng thì khó biết đang có đợt bán nào.

## 3. Users

| **Vai trò** | **Là ai** | **Muốn làm được việc gì** |
| --- | --- | --- |
| **Người bán** | Cá nhân hoặc cửa hàng nhỏ bán theo đợt qua mạng xã hội, nhận đơn đặt trước với số lượng giới hạn. | Muốn mở một đợt bán có hạn chót và giới hạn số lượng, nhận đủ đơn mà không phải đọc từng tin nhắn, rồi biết chính xác cần làm bao nhiêu sản phẩm cho từng tùy chọn và giao cho ai. |
| **Người mua** | Khách vào từ link người bán chia sẻ, hoặc tự tìm cửa hàng và phiên bán trên website. | Muốn đặt đúng món và đúng tùy chọn trong một lần, không cần nhắn qua lại, biết ngay đơn đã được nhận và xác nhận chưa, rồi thanh toán khi giá đã chốt. |
| **Quản trị viên** | Người vận hành website. | Muốn chỉ những người bán đã được duyệt mới mở được phiên bán, và ẩn được cửa hàng hoặc sản phẩm không phù hợp. |

## 4. Main Flow
**Luồng chính: Người bán tạo, quản lý và chốt phiên nhận đơn.**

1. **Tạo phiên bán:** Người bán đã được Quản trị viên phê duyệt đăng nhập vào hệ thống, tạo phiên nhận đơn và thiết lập sản phẩm, giá bán, các tùy chọn sản phẩm, số lượng giới hạn, thời hạn nhận đơn và thông tin nhận hàng.
2. **Mở phiên và chia sẻ liên kết:** Người bán mở phiên nhận đơn, có thể trong lúc livestream hoặc không. Hệ thống tạo đường liên kết công khai để chia sẻ qua Facebook, TikTok, Zalo hoặc các kênh khác. Người mua cũng có thể khám phá các cửa hàng và phiên đang mở ngay trên website.
3. **Tiếp nhận đơn hàng:** Người mua vào phiên bán, chọn sản phẩm, số lượng và các yêu cầu riêng, sau đó nhập thông tin liên hệ, địa chỉ hoặc điểm nhận hàng để gửi đơn. Hệ thống kiểm tra thời hạn và số lượng còn lại, ghi nhận đơn hàng và cấp mã tra cứu.
4. **Xử lý và xác nhận đơn:** Đơn có giá cố định, thông tin hợp lệ và không cần xử lý riêng có thể được tự động xác nhận, tùy cấu hình của Người bán. Với đơn cần báo giá hoặc có yêu cầu đặc biệt, Người bán cập nhật thông tin cuối cùng để Người mua chấp thuận. Đơn bị từ chối sẽ trả lại số lượng đã giữ.
5. **Thanh toán đơn hàng:** Khi đơn đã được xác nhận và có tổng tiền cuối cùng, Người mua thanh toán hoặc đặt cọc qua phương thức hệ thống hỗ trợ (F11). Trạng thái thanh toán được ghi nhận riêng với trạng thái xử lý đơn để Người bán theo dõi.
6. **Đóng nhận đơn:** Khi hết hạn hoặc khi muốn ngừng sớm, Người bán đóng phiên để không nhận thêm đơn mới. Những đơn đang chờ xác nhận, chờ khách duyệt giá hoặc chưa cập nhật thanh toán vẫn được tiếp tục theo dõi và xử lý.
7. **Chốt phiên và tổng hợp:** Sau khi xử lý hết các đơn đang chờ, Người bán hoàn tất phiên và xem bảng tổng hợp số lượng sản phẩm cần chuẩn bị theo từng loại và tùy chọn. Người bán có thể xuất file CSV các đơn đã xác nhận, gồm thông tin người nhận, số điện thoại, địa chỉ, yêu cầu riêng, giá cuối cùng và trạng thái thanh toán, để chuẩn bị và bàn giao hàng.

## 5. Scope

### 5.1. Building

- **F01 — Tài khoản & phân quyền:** đăng ký, đăng nhập cho Người bán và Người mua; Người bán phải chờ Quản trị viên duyệt; Người mua đặt hàng được mà không cần tài khoản.
- **F02 — Cửa hàng & sản phẩm:** mỗi Người bán có một cửa hàng, thêm/sửa/ẩn sản phẩm, tối đa 3 nhóm tùy chọn cho mỗi sản phẩm.
- **F03 — Phiên bán & link đặt hàng:** tạo phiên có hạn chót, ngày nhận, điểm hẹn, giới hạn số lượng; mở hoặc ngừng nhận đơn; chia sẻ link.
- **F04 — Khám phá:** Người mua xem và tìm cửa hàng, phiên đang mở.
- **F05 — Đặt hàng:** Người mua chọn sản phẩm, tùy chọn, số lượng và nhập thông tin nhận hàng.
- **F06 — Hạn mức & tra cứu:** chặn đơn vượt số lượng hoặc quá hạn; Người mua tra cứu trạng thái bằng mã đơn.
- **F07 — Xác nhận, chốt phiên & CSV:** xác nhận hoặc từ chối đơn, chốt phiên khi hết đơn chờ, xem tổng hợp và xuất CSV.
- **F08 — Quản trị cơ bản:** duyệt Người bán, khóa tài khoản, ẩn cửa hàng hoặc sản phẩm.
- **F09 — Báo giá một lần:** Người bán gửi giá hoặc nội dung cuối cho đơn đặc biệt, Người mua đồng ý hoặc từ chối.
- **F11 — Thanh toán thử nghiệm:** Người mua thanh toán hoặc đặt cọc qua một cổng thanh toán ở môi trường thử nghiệm; Người bán xem trạng thái thanh toán từng đơn.

*(Mã F10 không còn dùng: chức năng phản ánh đã chuyển sang Not building, xem N11.)*

**Giới hạn triển khai chi tiết**

| **ID** | **Role** | **Chức năng** | **Giới hạn triển khai** |
| --- | --- | --- | --- |
| F01 | Người bán, Người mua, Quản trị viên | Đăng ký, đăng nhập và phân quyền | Người mua và Người bán đăng ký tài khoản bằng thông tin cơ bản. Tài khoản Admin được tạo sẵn. Người bán mới đăng ký ở trạng thái chờ duyệt và chỉ quản lý được cửa hàng sau khi Admin chấp thuận. Người mua vẫn đặt hàng được mà không cần đăng nhập. |
| F02 | Người bán | Quản lý cửa hàng & sản phẩm | Mỗi Người bán quản lý một cửa hàng, có thể thêm, sửa, ẩn sản phẩm và thiết lập tối đa ba nhóm tùy chọn đơn giản cho mỗi sản phẩm. Hỗ trợ chọn một, chọn nhiều, nhập văn bản và phụ thu cố định. |
| F03 | Người bán | Tạo phiên & link đặt hàng | Tạo phiên với tên, hạn chót, ngày nhận, điểm hẹn và giới hạn số lượng cho từng sản phẩm. Người bán có thể mở hoặc ngừng nhận đơn và chia sẻ liên kết đặt hàng công khai. |
| F04 | Người mua | Khám phá cửa hàng, phiên bán | Hiển thị cửa hàng và các phiên đang mở, tìm theo tên hoặc lọc theo danh mục cơ bản. Khách cũng có thể vào thẳng phiên bán qua liên kết được chia sẻ. |
| F05 | Người mua | Gửi yêu cầu đặt hàng & thông tin nhận hàng | Khách chọn sản phẩm, tùy chọn, số lượng, rồi nhập họ tên, số điện thoại, địa chỉ liên hệ hoặc nhận hàng, hình thức nhận và ghi chú. Khách đã đăng nhập có thể dùng thông tin đã lưu. Mỗi đơn thuộc một cửa hàng và một phiên bán. |
| F06 | Trang web, Người mua | Kiểm tra hạn mức & tra cứu trạng thái | Trang web kiểm tra hạn chót và số lượng còn lại, không nhận đơn vượt giới hạn. Đơn chờ xác nhận được tạm giữ số lượng trong thời hạn xử lý. Khách tra cứu đơn bằng mã đơn. Người mua đã đăng nhập xem được lịch sử đơn của tài khoản mình. |
| F07 | Người bán | Xác nhận đơn, đóng phiên & tổng hợp | Đơn hợp lệ có thể được tự động xác nhận theo cấu hình của Người bán. Đơn đặc biệt phải xử lý thủ công. Khi đã ngừng nhận đơn, Người bán vẫn xử lý tiếp được các đơn còn tồn. Khi không còn đơn chờ, Người bán hoàn tất phiên và xuất CSV các đơn đã xác nhận, gồm thông tin nhận hàng, tùy chọn, số lượng, ghi chú, giá cuối cùng và trạng thái thanh toán. |
| F08 | Quản trị viên | Quản trị cơ bản | Quản trị viên xem danh sách yêu cầu đăng ký, duyệt hoặc từ chối Người bán, kích hoạt hoặc vô hiệu hóa tài khoản, và ẩn cửa hàng hoặc sản phẩm không phù hợp. |
| F09 | Người bán, Người mua | Xác nhận giá và yêu cầu đặc biệt với khách | Với đơn cần báo giá riêng hoặc có yêu cầu đặc biệt, Người bán kiểm tra, cập nhật thông tin hoặc giá cuối cùng rồi gửi cho Người mua chấp thuận. Với sản phẩm bán theo trọng lượng, Người bán nhập trọng lượng thực tế sau khi cân; hệ thống tính giá tham khảo bằng đơn giá nhân trọng lượng thực tế, và Người bán xác nhận giá cuối trước khi gửi. Nếu Người mua chấp thuận, đơn chuyển sang Đã xác nhận và có thể thanh toán theo F11. Nếu từ chối, đơn chuyển sang Từ chối và trả lại số lượng đã giữ. Mỗi đơn chỉ gửi báo giá một lần, không thương lượng nhiều vòng. |
| F11 | Người mua, Người bán | Thanh toán đơn hàng | Người mua có thể thanh toán hoặc đặt cọc trực tuyến sau khi đơn hàng và số tiền cuối cùng đã được xác nhận. Trang web tích hợp một cổng thanh toán ở môi trường thử nghiệm, ghi nhận kết quả giao dịch và cập nhật trạng thái thanh toán. Người bán xem được trạng thái thanh toán của từng đơn. Không làm chia tiền giữa nhiều cửa hàng, thanh toán nhiều đợt hay hoàn tiền tự động. |

**Kế hoạch 8 tuần (dự kiến)**

| **Tuần** | **Phần việc** |
| --- | --- |
| 1–2 | Thiết kế dữ liệu; F01 tài khoản & phân quyền; F08 duyệt Người bán |
| 3–4 | F02 cửa hàng & sản phẩm; F03 tạo phiên & link đặt hàng |
| 5 | F05 đặt hàng; F06 kiểm tra hạn mức & tra cứu; F04 khám phá |
| 6 | F07 xác nhận, chốt phiên & CSV; F09 báo giá một lần |
| 7 | F11 thanh toán thử nghiệm |
| 8 | Kiểm thử toàn bộ luồng chính, sửa lỗi, hoàn thiện giao diện responsive |

Nếu bị trễ tiến độ, nhóm làm F04 và F11 sau cùng, vì luồng chính của Người bán (F02, F03, F05–F07, F09) không phụ thuộc vào hai chức năng này.

### 5.2. Not Building

| **ID** | **Không xây dựng** | **Chi tiết loại trừ** |
| --- | --- | --- |
| N01 | Tích hợp vận chuyển | Không tính cước, tạo vận đơn, theo dõi vị trí shipper hay kết nối đối tác giao hàng. **Vẫn thu thập và lưu địa chỉ/điểm nhận và số điện thoại, để Người bán tự giao, hẹn khách đến lấy hoặc xuất CSV bàn giao ngoài trang web.** |
| N02 | Tích hợp mạng xã hội | Không đọc hay tự chốt đơn từ bình luận, inbox, livestream hoặc qua API Facebook/TikTok/Zalo. Người bán tự chia sẻ link. |
| N03 | Giỏ hàng đa cửa hàng | Không đặt sản phẩm của nhiều cửa hàng trong cùng một đơn. |
| N04 | Chat và thông báo tự động | Không làm chat thời gian thực, không gửi thông báo tự động qua SMS, email hay Zalo. |
| N05 | Đánh giá và gợi ý | Không làm đánh giá, xếp hạng, quảng cáo trả phí hay gợi ý sản phẩm bằng AI. |
| N06 | Nghiệp vụ sản xuất phức tạp | Không quản lý nguyên liệu, phân ca, vận chuyển lạnh hay tối ưu lịch sản xuất. |
| N07 | Các nghiệp vụ tài chính và quản trị nâng cao | Không làm hoàn tiền tự động, đối soát hoa hồng, chia tiền giữa nhiều cửa hàng, ví nội bộ, xử lý tranh chấp tài chính hay xác minh danh tính tự động. Thanh toán chỉ trong phạm vi F11. |
| N08 | Ứng dụng mobile native | Chỉ làm web responsive, không làm ứng dụng Android/iOS riêng. |
| N09 | Tùy biến giá/đơn phức tạp | Không làm công thức định giá nhiều điều kiện, tự động điều chỉnh giá theo thị trường hay thương lượng báo giá nhiều vòng. Trang web chỉ tính đơn giá nhân trọng lượng thực tế, và Người bán phải xác nhận giá cuối trước khi gửi Người mua duyệt. |
| N10 | Tài khoản nâng cao | Không làm đăng nhập bằng mạng xã hội, điểm thưởng, chương trình thành viên hay xác minh tài khoản bằng OTP. |
| N11 | Phản ánh và khiếu nại (trước đây là F10) | Không làm chức năng gửi, tiếp nhận và xử lý phản ánh hay khiếu nại giữa Người mua, Người bán và Quản trị viên. Người mua liên hệ thẳng với Người bán qua số điện thoại cửa hàng. Quản trị viên chỉ ẩn cửa hàng hoặc sản phẩm không phù hợp theo F08. |

## 6. Screens

Ba màn hình nằm trong `wireframes/Wireframe.html`. Ảnh chụp từng màn là `wireframes/screen1.png`, `screen2.png`, `screen3.png`. Thanh **1 Tạo phiên › 2 Theo dõi đơn › 3 Chốt phiên** ở đầu mỗi màn (và menu bên trái) cho biết Người bán đang ở bước nào. Thanh này chỉ cho chuyển sang bước sau khi bước trước đã xong.

**Screen 1 — Tạo phiên bán và cấu hình tùy chọn**
Người bán muốn tạo một phiên bán để nhận đơn đặt trước với số lượng giới hạn. Họ nhập **Tên phiên bán**, **Mô tả ngắn**, **Hạn nhận đơn**, **Ngày khách nhận hàng** và **Địa chỉ / điểm hẹn nhận tại shop**. Trong phần **Sản phẩm & giới hạn tiếp nhận**, Người bán đặt giá, số lượng tối đa, cách xác nhận đơn và các nhóm tùy chọn như kích thước bánh, hương vị hay lời chúc. Bấm **+ Thêm nhóm** hoặc **Xóa nhóm** để chỉnh những thông tin Người mua phải điền khi đặt hàng. Người bán xem lại trong khung **Xem trước phiên bán** trước khi công khai. Khi bấm **Tạo & mở phiên bán**, hệ thống tạo link đặt hàng và chuyển sang Screen 2 để theo dõi đơn.

**Screen 2 — Theo dõi và xử lý đơn hàng**
Người bán muốn theo dõi đơn gửi đến và xác nhận những đơn sẽ chuẩn bị. Họ xem các ô **Đã nhận**, **Còn có thể nhận**, **Tổng đơn hàng**, **Đã thanh toán**, và bảng **Đơn hàng vừa tiếp nhận** với cột trạng thái và cột thanh toán của từng đơn. Bấm **Chi tiết** để xem sản phẩm, tùy chọn, số điện thoại và địa chỉ nhận hàng. Với đơn đang chờ thông thường, Người bán bấm **Xác nhận đơn** hoặc **Từ chối (trả lại suất)**. Với đơn có yêu cầu đặc biệt, Người bán cập nhật nội dung rồi bấm **Gửi nội dung & giá để khách xác nhận**. Người bán có thể bấm **Sao chép link đặt hàng** để chia sẻ phiên. Nút **Khách tra cứu đơn** mở phần tra cứu bằng mã đơn: ở đó Người mua xem trạng thái đơn, và với đơn đang chờ duyệt giá thì bấm **Tôi đồng ý nội dung & giá cuối** (đơn chuyển sang Đã xác nhận) hoặc **Tôi không đồng ý** (đơn bị từ chối và trả lại suất). Khi không còn đơn chờ, Người bán bấm **Chốt phiên & xem tổng hợp** để đóng phiên và chuyển sang Screen 3. Nếu vẫn còn đơn chờ, hệ thống báo số đơn cần xử lý và chưa cho chốt.

**Screen 3 — Chốt phiên và tổng hợp hàng cần chuẩn bị**
Người bán muốn tổng hợp các đơn đã xác nhận để chuẩn bị hàng sau khi phiên kết thúc. Họ xem **Danh sách cần chuẩn bị** (tổng sản phẩm, số đơn đã xác nhận, số đơn bị từ chối) và **Phân bổ theo tùy chọn** để biết cần làm bao nhiêu theo từng kích thước và hương vị. Người bán đối chiếu **Danh sách người nhận hàng**, gồm số lượng, thành tiền và trạng thái thanh toán của từng đơn, với **Phiếu tổng hợp phiên bán** trước khi đóng gói và bàn giao. Bấm **Xuất danh sách CSV** hoặc **Xuất CSV** để tải danh sách các đơn đã xác nhận, kèm thông tin người nhận, yêu cầu sản phẩm và trạng thái thanh toán. Bấm **In phiếu** để in bảng tổng hợp, hoặc **Xem lại đơn** để quay về Screen 2 kiểm tra. Sau khi lưu danh sách, Người bán bấm **Bắt đầu phiên mới** để quay lại Screen 1 và tạo phiên tiếp theo.
