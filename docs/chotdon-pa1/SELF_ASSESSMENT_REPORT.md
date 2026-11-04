# Self-Assessment Report

**Dự án:** ChốtĐơn — Website hỗ trợ nhận và quản lý đơn đặt trước theo phiên
**Bài nộp:** PA#1 — Idea and Wireframe (CSC13008 · 24KTPM1)
**Nhóm:** Phạm Nhựt Anh (24127014) · Nguyễn Tiến Minh (24127079) · Nguyễn Trường Sơn (24127233)
**Tên file nộp:** `24127014-24127079-24127233_90.zip`

| # | Tiêu chí | Tối đa | Tự chấm | Bằng chứng (file & mục) | Chưa làm được |
|---|---|---:|---:|---|---|
| 1 | The problem and the users | 20 | 19 | `PROPOSAL.md` §2: một đoạn văn ngắn nêu vấn đề của người bán nhỏ nhận đơn rời rạc qua mạng xã hội và của người mua không biết đơn đã được nhận chưa, không dùng "platform"/"ecosystem". §3: ba loại người dùng (Người bán, Người mua, Quản trị viên), cột "Muốn làm được việc gì" ghi rõ việc mỗi người cần làm. | Chưa phỏng vấn người bán thật để kiểm chứng vấn đề. |
| 2 | Scope, with a Not building list | 15 | 13 | `PROPOSAL.md` §5.1: danh sách Building ngắn, mỗi chức năng 1 dòng (F01–F09, F11), bảng giới hạn triển khai chi tiết và kế hoạch 8 tuần có thứ tự ưu tiên khi bị trễ. §5.2: Not building gồm 11 mục cụ thể (N01–N11), trong đó có chức năng phản ánh (trước đây là F10) đã bị bỏ khỏi phạm vi. | Building vẫn có 10 chức năng, gồm cả thanh toán thử nghiệm (F11). Kế hoạch 8 tuần mới là dự kiến, chưa kiểm chứng qua làm thực tế. |
| 3 | Three screens of the main flow | 35 | 32 | `wireframes/Wireframe.html` và ảnh `wireframes/screen1.png`, `screen2.png`, `screen3.png`: Screen 1 Tạo phiên bán → Screen 2 Theo dõi & xác nhận đơn → Screen 3 Chốt phiên & tổng hợp. Có thể bấm qua lại, đều thuộc luồng chính của Người bán. Mọi nút đều có điểm đến được giải thích trong `PROPOSAL.md` §6. Không có nút chỉ dùng để demo. | Chỉ là prototype HTML với dữ liệu mẫu, không có backend. Các bước của Người mua chỉ thể hiện qua trạng thái đơn, cột thanh toán và phần "Khách tra cứu đơn", không vẽ thành màn riêng. |
| 4 | Each screen explained | 15 | 14 | `PROPOSAL.md` §6: mỗi màn có một đoạn mở đầu bằng "Người bán muốn…", nêu thao tác, từng nút, kết quả và màn tiếp theo (1 → 2 → 3; Xem lại đơn → 2; Bắt đầu phiên mới → 1), kể cả 2 nút Người mua dùng để duyệt giá. Tên nút trong lời giải thích trùng với nhãn trên wireframe. | Chưa thử cho người ngoài nhóm đọc. |
| 5 | AI-LOG.md | 15 | 12 | `AI-LOG.md`: công cụ của từng thành viên; 4 phase, phần của mỗi người ghi Hỏi / Giữ / Bỏ kèm lý do (có đặt tên, làm wireframe); mỗi phase có dòng "Nhóm thống nhất" trỏ tới PROPOSAL. | Giờ giấc chỉ gần đúng, và log được tổng hợp sau khi làm xong. Chưa đính kèm link các đoạn chat gốc. |
| **Tổng** | | **100** | **90** | | |

## Những gì nhóm chưa làm được

- Chưa khảo sát hay phỏng vấn người bán và người mua thật.
- Wireframe là prototype chạy trong trình duyệt với dữ liệu mẫu, chưa thử với người dùng.
- Kế hoạch 8 tuần là dự kiến. Nếu bị trễ, nhóm làm F04 và F11 sau cùng.
- AI-LOG được tổng hợp lại từ lịch sử chat sau khi làm xong, chưa có link chat gốc.
