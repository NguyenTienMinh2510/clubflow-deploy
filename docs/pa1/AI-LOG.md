# AI-LOG — ChốtĐơn (PA#1: Idea and Wireframe)

CSC13008 · 24KTPM1 · Thời gian dùng AI: 14/10/2026 – 17/10/2026

## Tóm tắt

Có, nhóm có dùng trợ lý AI. Mỗi thành viên dùng AI riêng để **tạo ý tưởng và kiểm tra lại**. Những gì đã ghi trong `PROPOSAL.md` là **kết quả nhóm thống nhất** sau khi họp. Log chia làm 4 phase. Trong mỗi phase, phần của từng thành viên ghi theo cùng một khung: **Hỏi AI gì → Giữ lại gì → Bỏ / sửa gì, vì sao**. Cuối mỗi phase có dòng **Nhóm thống nhất**, ghi kết quả cuối và trỏ tới mục tương ứng trong PROPOSAL.

| Thành viên | MSSV | Công cụ AI |
|---|---|---|
| Phạm Nhựt Anh | 24127014 | Google Gemini 3.8 Flash (Web), Gemini 3.8 Flash trong Antigravity |
| Nguyễn Tiến Minh | 24127079 | Google Gemini; ChatGPT (qua Codex và Web); Claude (gộp log, đối chiếu file nộp) |
| Nguyễn Trường Sơn | 24127233 | ChatGPT (Web) |

---

## Phase 1 — Đọc và phân tích rubric (14–15/10)

**Minh · Gemini, ChatGPT (Codex)**
- **Hỏi:** Tách các file phải nộp, cách đặt tên zip, cơ chế Honesty adjustment. Soạn tài liệu chuẩn bị họp nhóm. Giải thích thế nào là "vấn đề thật" và "người dùng kèm việc cần làm". Nêu những gì AI-LOG cần có để đạt 13–15 điểm.
- **Giữ:** Problem viết trong 1 đoạn, không dùng "platform"/"ecosystem". Not building gồm các mục cụ thể. 3 màn hình phải liên tiếp trong luồng chính. AI-LOG chỉ ghi những gì có thật.
- **Bỏ:** Ý định vẽ màn Login/Register/Settings/About, vì rubric chỉ cho 10–19/35 điểm.

**Anh · Antigravity**
- **Hỏi:** Phân tích rubric và tài liệu họp: cấu trúc PROPOSAL, 5 tiêu chí, các lỗi bị trừ điểm.
- **Giữ:** Khung 20/15/35/15/15 và câu *"Boring and finished beats ambitious and imaginary"*.
- **Bỏ:** Cách viết Not building chung chung kiểu "không làm tính năng nâng cao", vì rubric chỉ cho 8–12/15 điểm.

**Sơn · ChatGPT**
- **Hỏi:** Phân rã đề bài. Hỏi wireframe có bắt buộc đen trắng không. Hỏi Main Flow có bắt buộc 5 bước không.
- **Giữ:** Lấy rubric làm chuẩn cuối cùng. Wireframe dạng HTML được rubric chấp nhận.
- **Sửa lại AI:** AI coi danh sách 5 bước do chính nó đề xuất là yêu cầu của rubric. Sơn đối chiếu lại và thấy rubric không quy định số bước.

> **Nhóm thống nhất:** Bài nộp gồm 4 file theo rubric. Ba màn hình đều thuộc luồng chính, không có màn đăng nhập hay cài đặt.

---

## Phase 2 — Tìm ý tưởng và chọn đề tài (15–16/10)

**Minh · Gemini, ChatGPT (Codex)**
- **Hỏi:** Nhờ Gemini gợi ý ý tưởng cho sinh viên. Gemini đưa 5 ý tưởng: Team Meeting Slot Finder, Club Fund Tracker, Peer-Review Grader, GPA Calculator, Dorm Chore Rotation. Sau đó nhờ Codex so sánh Slot Finder với 4 phương án khác (chi tiêu chung, đồ thất lạc, ghép bạn học, quản lý công việc nhóm).
- **Giữ:** Chọn Slot Finder, rồi nhờ Gemini nâng cấp thành **Student Part-Time Shift Scheduler** (ca làm theo lịch học, định mức vai trò, duyệt đổi ca) để mang ra họp nhóm.
- **Bỏ:** Các phương án còn lại, vì phát sinh quy tắc tiền bạc, cần kiểm duyệt nội dung, cần nhiều người dùng hoặc phạm vi quá rộng.

**Sơn · ChatGPT**
- **Hỏi:** Nhờ gợi ý web thương mại. AI đưa CampusHub Lite, RallyGear, ShuttleMart, DormKit. Sơn đưa ý tưởng **ChốtĐơn** của mình và hỏi nó khác Shopee/TikTok Shop ở đâu. Nhờ phản biện để bác bỏ Shift Scheduler và Warranty Tracker. Nhờ xếp top 3 trong 5 ý tưởng.
- **Giữ:** Điểm khác biệt là nhận đơn đặt trước **theo phiên**, có hạn chót, giới hạn số lượng, chốt phiên và tổng hợp hàng cần làm. Ba vai trò: Admin, Người bán, Người mua. Các luận điểm phản biện Shift Scheduler: ca làm có nhiều ràng buộc, khó có dữ liệu lịch đúng, đã có Homebase/Deputy, khó kiểm thử.
- **Bỏ / sửa AI:** Không chọn các shop thông thường do AI gợi ý. AI cho rằng khác biệt nằm ở "có giỏ hàng", Sơn phản bác vì TikTok đã có giỏ hàng. AI coi Người bán là nhân viên của Admin, Sơn yêu cầu tách rõ ba vai trò. Bảng top 3 của AI chỉ để tham khảo.

**Anh · Gemini Web, Antigravity**
- **Hỏi:** Khảo sát kênh bán bánh và đồ homemade ở Việt Nam. So sánh với ShopeeFood. Liệt kê khó khăn của người bán và người mua khi bán qua Facebook/Zalo. Brainstorm giải pháp cho người bán nhỏ bán theo đợt.
- **Giữ:** ShopeeFood/GrabFood được thiết kế cho giao ngay và thực đơn cố định, lại thu chiết khấu cao, nên không hợp với hàng làm theo mẻ và đặt trước. Khó khăn chính: phải đọc từng tin nhắn, dễ nhận lố số lượng, khách không biết đơn đã được ghi nhận chưa. Giải pháp: nhận đơn qua **một đường link** chia sẻ lên mạng xã hội.
- **Bỏ:** Mảng đồ thủ công khô và các sàn quốc tế. Trình tùy biến sản phẩm nhiều lớp. Tự đọc bình luận/livestream qua API mạng xã hội. Tích hợp hãng giao hàng. Lý do: quá sức trong 8 tuần và phụ thuộc bên thứ ba.

> **Nhóm thống nhất:** Sau khi họp, nhóm chọn **ChốtĐơn**: công cụ web giúp người bán nhỏ nhận đơn đặt trước theo phiên từ link chia sẻ. Vấn đề và người dùng ghi trong PROPOSAL §2–3. Shift Scheduler và các ý tưởng khác chỉ dùng để so sánh trong lúc chọn đề tài.

---

## Phase 3 — Đánh giá ý tưởng theo rubric và chốt phạm vi (15–16/10)

**Sơn · ChatGPT**
- **Hỏi:** Nhờ chấm thử nghiêm khắc theo rubric (prompt "STRICT PROPOSAL & WIREFRAME EVALUATOR", chấm 4 tiêu chí = 85 điểm). Hai bản nháp được 70/85 và 67/85. Hỏi cách sửa Scope. Bàn các luật nghiệp vụ: số lượng tối thiểu, bước xác nhận, địa chỉ, yêu cầu riêng, hàng bán theo cân.
- **Giữ:** Sửa các lỗi AI chỉ ra: Building và Not building mâu thuẫn, trạng thái đơn chưa rõ, số liệu giữa các màn bị lệch, không được chốt phiên khi còn đơn chờ. Mỗi sản phẩm có tối đa 3 nhóm tùy chọn. Tách bước "đã gửi" với "đã xác nhận". Lưu họ tên, SĐT, địa chỉ và xuất CSV. Hàng theo cân tính bằng `đơn giá × khối lượng`, Người bán duyệt giá cuối.
- **Bỏ / sửa AI:** (1) AI khuyên bỏ F10 (phản ánh) và F11 (thanh toán) khỏi MVP. Lúc đó nhóm vẫn giữ cả hai nhưng giới hạn lại. Đến Phase 4, khi rà soát lại theo rubric, nhóm chuyển F10 sang Not building và chỉ giữ F11 (một cổng thanh toán thử nghiệm). (2) Không áp dụng điều kiện "đủ số lượng tối thiểu mới bán", vì như vậy thành ra mua chung. (3) AI nói không giao hàng thì không cần lưu địa chỉ, nhóm vẫn lưu để Người bán tự giao. (4) AI đề xuất chat thời gian thực, nhóm dùng ô tùy chọn và ghi chú thay thế. (5) AI hiểu nhầm hàng theo cân là "định giá phức tạp", Sơn chỉ ra đó chỉ là một phép nhân. Điểm AI chấm thử không coi là điểm thật.

**Anh · Gemini Web, Antigravity**
- **Hỏi:** Đánh giá tính khả thi trên 4 mặt. Viết lại bản nháp Problem cho chặt hơn. Đối chiếu ChốtĐơn với từng tiêu chí rubric. Lập danh sách Not building.
- **Giữ:** Problem đi theo mạch: bối cảnh, rồi khó khăn của người bán và người mua, rồi lý do cần làm. Có giới hạn số lượng theo phiên để không nhận lố đơn. Ba màn hình liền nhau, cùng của Người bán.
- **Bỏ / sửa AI:** Bỏ phần mô hình kinh doanh (hoa hồng, gói thuê bao) và ví giữ tiền (escrow). Thay chữ "nền tảng" bằng "website"/"hệ thống". Không dùng nguyên văn bản Not building 11 mục của AI. Bỏ gợi ý "không tạo tài khoản cho người mua".

**Minh · ChatGPT (Codex), Gemini**
- **Hỏi:** Nhờ chuẩn hóa nội dung đề tài theo rubric: Problem không có từ cấm, Not building có ít nhất 4–5 mục cụ thể, mọi nút trên 3 màn đều được giải thích.
- **Giữ:** Dùng bộ tiêu chí này làm checklist khi nhóm rà soát PROPOSAL.
- **Bỏ:** Đồng bộ Google Calendar/Outlook và các từ quảng cáo như "all-in-one solution".

> **Nhóm thống nhất (bản cuối):** Building gồm F01–F09 và F11, trong đó thanh toán (F11) chỉ dùng cổng thử nghiệm. Phản ánh (trước đây là F10) đã chuyển sang Not building thành N11, nên Not building gồm N01–N11. Người mua có thể tạo tài khoản nhưng không bắt buộc (F01). Xem PROPOSAL §4–5.

---

## Phase 4 — Viết Proposal, đặt tên, làm wireframe và đóng gói (16–17/10)

**Sơn · ChatGPT**
- **Hỏi:** Đặt tên: "Tên trang web nên là gì?", "Project proposal tiếng Việt gọi là gì?". Nhờ viết 3 màn hình. Nhờ dựng HTML có thể bấm qua lại, rồi viết prompt đổi sang đen trắng mà không sửa chữ hay luồng. Đặt quy tắc viết mục Screens: mở đầu bằng "Người bán muốn…", 5–7 câu, ghi rõ nút nào dẫn đến đâu.
- **Giữ:** Tên **ChốtĐơn**. File `wireframes/Wireframe.html`. Lời giải thích trong PROPOSAL §6.
- **Bỏ / sửa AI:** Không dùng tagline AI gợi ý. Bỏ cụm "theo phiên từ mạng xã hội", vì đọc lên tưởng phiên chạy ngay trên Facebook. AI đưa trước bộ 3 màn của Khách hàng (Storefront → Checkout → Confirmation), nhóm đổi sang 3 màn của Người bán. Không đồng ý rằng đen trắng là bắt buộc, chọn đen trắng chỉ vì phong cách. Bỏ cách viết "Màn hình gồm…" (chỉ liệt kê thành phần). Không giải thích các nút demo như chức năng thật.

**Anh · Antigravity**
- **Hỏi:** Chuẩn hóa PROPOSAL. Kiểm tra lời giải thích có khớp với từng nút trên wireframe không.
- **Giữ:** Screen 3 nhấn mạnh bảng số lượng theo từng tùy chọn và nút xuất CSV.
- **Bỏ:** Màu trang trí và logo. Ký tự mũi tên (dễ lỗi font).

**Minh · Gemini, Codex, Claude**
- **Hỏi:** Gộp log của 3 người thành một AI-LOG theo rubric. Đối chiếu wireframe và SELF_ASSESSMENT với PROPOSAL bản cuối.
- **Giữ:** AI-LOG chia 4 phase, mỗi phase ghi theo Hỏi / Giữ / Bỏ. Wireframe được sửa cho khớp với PROPOSAL:
  - Mẫu sản phẩm đổi sang bánh kem (kích thước, hương vị, lời chúc).
  - Trạng thái đơn đặt đúng tên trong PROPOSAL.
  - Thêm cột trạng thái thanh toán cho F11.
  - Bỏ các nút chỉ dùng để demo.
  - Dùng thống nhất "Người bán"/"Người mua".
- **Hỏi tiếp:** Cần sửa gì để đạt điểm cao nhất ở từng tiêu chí.
- **Giữ:** Theo góp ý của Claude, nhóm đã:
  - Rút gọn đoạn Problem.
  - Viết lại cột Users theo việc người dùng muốn làm.
  - Viết Building thành danh sách ngắn, kèm kế hoạch 8 tuần.
  - Chuyển F10 (phản ánh) sang Not building thành N11.
  - Bổ sung §6 cho đủ mọi nút.
  - Sửa bảng ở Screen 3 để không phải cuộn ngang, và thêm ảnh chụp 3 màn.
- **Bỏ / sửa AI:**
  - Bản gộp đầu tiên của Claude không tách phần của từng thành viên trong mỗi phase, nên nhóm yêu cầu làm lại.
  - Claude đề xuất chuyển cả F11 sang Not building để chắc điểm. Nhóm chỉ chuyển F10 và vẫn giữ F11.
  - Claude đề xuất tự chấm 90 rồi 97. Nhóm chọn mức thấp hơn để an toàn với cơ chế Honesty adjustment.

> **Nhóm thống nhất:** Ba màn hình: Tạo phiên bán → Theo dõi và xử lý đơn → Chốt phiên và tổng hợp (PROPOSAL §6, `wireframes/Wireframe.html`). Tự chấm trong `SELF_ASSESSMENT_REPORT.md`.

---

## Ghi chú trung thực

- Phần nhóm tự làm, không dùng AI: họp chọn đề tài; Anh tự soạn bảng F01–F11 và N01–N10; kiểm tra lại mọi điều AI nói bằng cách đọc rubric.
- Giờ giấc lấy theo lịch sử chat nên chỉ gần đúng. Điểm AI chấm thử (70/85, 67/85) chỉ để tự sửa bài, không phải điểm chính thức.
- Log được tổng hợp lại sau khi làm xong. Mỗi dòng đều dựa trên một lượt trao đổi có thật.
