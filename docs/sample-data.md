# Dữ liệu mẫu chung — ClubFlow PA#2

Cả 3 trang **chỉ dùng dữ liệu trong file này**. Nhờ vậy ngày tháng, con người và số liệu khớp nhau giữa các trang. Nguồn: `docs/clubflow/ClubFlow-final-project-brief.pdf` và `docs/pa1/screen1-3.png` (ảnh Stitch của brief). File này đã sửa sẵn các lỗi trong mục *Fix these* của brief (xem mục 7).

Chữ trên giao diện (tên nút, nhãn trạng thái, tiêu đề) giữ **tiếng Anh như brief và ảnh Stitch**: `Publish Campaign`, `Shortlist Candidate`, `Proposed`, `Unassigned`, `Conflict`, `Approve & Confirm Schedule`… Tên người là tên tiếng Việt.

Muốn đổi dữ liệu thì báo Minh. Sửa file này trước, rồi mới sửa trang.

## 1. Mốc thời gian (một mốc duy nhất cho cả 3 trang)

| Mốc | Ngày | HTML |
|---|---|---|
| Mở nhận đơn | Tue, Sep 15, 2026 · 00:00 | `<input type="date" value="2026-09-15">` |
| Đóng nhận đơn | Fri, Oct 30, 2026 · 23:59 | `<input type="date" value="2026-10-30">` |
| Thời gian nhận đơn | 45 days | Oct 30 − Sep 15 |
| Ngày phỏng vấn | Sat, Nov 7, 2026 · 09:00–12:00 | `<time datetime="2026-11-07">` |

Thứ tự luôn là: mở đơn, rồi đóng đơn, rồi phỏng vấn. Mỗi trang là một thời điểm khác nhau của **cùng một chiến dịch**:

- `index.html`: chiến dịch đang là **Draft**, trước Sep 15.
- `review.html`: đơn đã đóng (sau Oct 30), còn 1 đơn chưa duyệt.
- `schedule.html`: bản lịch nháp (**Draft schedule**) cho ngày Nov 7, chưa được xác nhận.

## 2. CLB, chiến dịch, người dùng

| Trường | Giá trị |
|---|---|
| CLB | Student Activities Board (SAB) |
| Tên chiến dịch | SAB Recruitment 2026 |
| Mô tả | Join our student community and help organize creative campus events, lead multimedia storytelling, and foster campus life across university cohorts. |
| Hướng dẫn nộp đơn | Fill in your student information, attach your CV as a PDF (max 5 MB), write a motivation statement (max 300 words), and choose the interview time slots you can attend. Submit one application for each position you apply for. |
| Người đăng nhập (Executive) | **Đặng Hải Yến** · Recruitment Lead, SAB · avatar `HY` |

Không có chữ "Verified" ở bất kỳ đâu (xác minh tài khoản trường nằm trong *Not Building*).

## 3. Vị trí tuyển (Screen 1)

| Vị trí | Ban | Quota | Mô tả | Yêu cầu |
|---|---|---|---|---|
| Content Team Specialist | Media & Communications | 3 | Write engaging social media posts, press copy, and campaign narratives. | Strong copywriting skills, familiarity with university channels, creative storytelling |
| Event Operations Coordinator | Logistics & Planning | 5 | Support on-ground logistics, venue booking coordination, and stage management during events. | Teamwork, problem-solving under pressure, on-site event coordination experience |
| Media & Visual Designer | Creative Arts | 2 | Produce poster designs, stage visuals, digital flyers, and help with club event photography. | Proficiency in Canva or Adobe Creative Suite, basic photography, a visual design portfolio |

Tổng quota: **10** suất. Tên ngắn dùng trong bảng ở Screen 2 và 3: **Content Team**, **Event Operations**, **Design & Media**.

## 4. Người phỏng vấn, phòng, lịch rảnh

Người phỏng vấn **không trùng** với ứng viên hay Executive.

| Người phỏng vấn | Phụ trách vị trí | Rảnh ngày Nov 7 |
|---|---|---|
| Ngô Thanh Tâm | Content Team | 09:00–10:40 |
| Lương Bảo Châu | Design & Media | 09:00–10:00 |
| Phạm Minh Đức | Event Operations | 09:00–11:00 |

| Phòng (chọn từ danh sách có sẵn, mỗi lúc 1 buổi) |
|---|
| Room A (Media Lab) |
| Room B (Conference Room) |
| Room C (Studio) |

Tham số tạo lịch: Target date **Nov 7, 2026** · Time window **09:00–12:00** · Slot duration **20 min** · **3 rooms** · **3 interviewers**.

## 5. Mười hai đơn ứng tuyển (Screen 2)

Có 12 đơn từ 11 sinh viên. **Nguyễn Hoài An** nộp 2 vị trí nên có 2 đơn riêng là A01 và A02, giống ví dụ ở mục 3.4 của brief.

**Mục dài để thử bố cục:** tên ở A10, statement ở A12.

| Mã | Ứng viên | MSSV | Email | Vị trí | Nộp lúc | Trạng thái |
|---|---|---|---|---|---|---|
| A01 | Nguyễn Hoài An | 24127301 | an.nguyenhoai@univ.edu.vn | Content Team | Oct 2, 2026 · 14:05 | Shortlisted |
| A02 | Nguyễn Hoài An | 24127301 | an.nguyenhoai@univ.edu.vn | Design & Media | Oct 2, 2026 · 14:22 | Shortlisted |
| A03 | Lê Thu Hà | 24127118 | ha.lethu@univ.edu.vn | Content Team | Sep 18, 2026 · 09:41 | Shortlisted |
| A04 | Trần Gia Huy | 23127045 | huy.trangia@univ.edu.vn | Event Operations | Sep 21, 2026 · 20:10 | Shortlisted |
| A05 | Phạm Quốc Bảo | 24127260 | bao.phamquoc@univ.edu.vn | Design & Media | Sep 25, 2026 · 11:30 | Shortlisted |
| A06 | Đỗ Đức Thắng | 23127412 | thang.doduc@univ.edu.vn | Event Operations | Sep 29, 2026 · 16:48 | Shortlisted |
| A07 | Vũ Mai Linh | 25127033 | linh.vumai@univ.edu.vn | Content Team | Oct 6, 2026 · 08:15 | Shortlisted |
| A08 | Hoàng Thảo Vy | 25127187 | vy.hoangthao@univ.edu.vn | Event Operations | Oct 11, 2026 · 22:03 | Shortlisted |
| A09 | Bùi Quang Huy | 24127095 | huy.buiquang@univ.edu.vn | Design & Media | Oct 14, 2026 · 13:27 | Rejected |
| A10 | **Tôn Nữ Hoàng Phương Khánh Ngọc** | 25127240 | ngoc.tonnuhoangphuongkhanh@univ.edu.vn | Event Operations | Oct 19, 2026 · 19:56 | Rejected |
| A11 | Trương Minh Khoa | 23127356 | khoa.truongminh@univ.edu.vn | Content Team | Oct 23, 2026 · 10:02 | Rejected |
| A12 | Mai Phương Thảo | 25127402 | thao.maiphuong@univ.edu.vn | Event Operations | Oct 28, 2026 · 21:14 | Pending Review |

**Số liệu Screen 2:**

| Ô | Giá trị | Kiểm tra |
|---|---|---|
| Total Applications | **12** applications · 11 students | |
| Pending Review | **1** | A12 |
| Shortlisted | **8** | A01–A08 |
| Rejected | **3** | A09–A11 |
| Theo vị trí | Content Team 4 · Event Operations 5 · Design & Media 3 | 4 + 5 + 3 = 12 |
| Phân trang | Showing 1–12 of 12 | một trang |

**Khung chi tiết đơn đang mở: A12 Mai Phương Thảo** (Pending Review)

| Trường | Giá trị |
|---|---|
| Liên hệ | thao.maiphuong@univ.edu.vn · 0912 345 678 |
| Năm học / ngành | Year 2 · Business Administration |
| Vị trí | Event Operations Coordinator · Logistics & Planning |
| Statement (74 / 300 words) | I coordinated logistics for two faculty events this year: the Freshman Welcome Day for about 400 students and a charity book fair. I booked rooms, prepared check-in lists and kept a shared timeline so every volunteer knew their shift. I want to join Event Operations because I enjoy turning a plan into a day that runs on time, and I want to learn how SAB handles larger campus events with several teams working together. |
| CV | MaiPhuongThao_CV.pdf · PDF · 1.2 MB · uploaded Oct 28, 2026 |
| Lịch rảnh Nov 7 | 09:00–11:00 |
| Internal note (chỉ Executive thấy) | Ran logistics for two faculty events. Check whether she can also help on weekends. |
| Nút | Reject · Close · **Shortlist Candidate** |

## 6. Lịch phỏng vấn nháp (Screen 3)

Chỉ xếp 8 đơn **Shortlisted** (A01–A08). Ứng viên A08 chỉ rảnh 11:00–12:00. Mọi ứng viên khác rảnh 09:00–11:00.

| Mã | Ứng viên | Vị trí | Giờ (Nov 7) | Người phỏng vấn | Phòng | Trạng thái |
|---|---|---|---|---|---|---|
| A03 | Lê Thu Hà | Content Team | 09:00–09:20 | Ngô Thanh Tâm | Room A (Media Lab) | Proposed |
| A04 | Trần Gia Huy | Event Operations | 09:00–09:20 | Phạm Minh Đức | Room B (Conference Room) | Proposed |
| A05 | Phạm Quốc Bảo | Design & Media | 09:00–09:20 | Lương Bảo Châu | Room C (Studio) | Proposed |
| A01 | Nguyễn Hoài An | Content Team | 09:20–09:40 | Ngô Thanh Tâm | Room A (Media Lab) | **Conflict** |
| A02 | Nguyễn Hoài An | Design & Media | 09:20–09:40 | Lương Bảo Châu | Room C (Studio) | **Conflict** |
| A06 | Đỗ Đức Thắng | Event Operations | 09:20–09:40 | Phạm Minh Đức | Room B (Conference Room) | Proposed |
| A07 | Vũ Mai Linh | Content Team | 09:40–10:00 | Ngô Thanh Tâm | Room A (Media Lab) | Proposed |
| A08 | Hoàng Thảo Vy | Event Operations | — | — | — | **Unassigned** |

**Conflict thật (cùng ứng viên trùng giờ):** Nguyễn Hoài An has two interviews at 09:20–09:40: A01 (Content Team, Room A) and A02 (Design & Media, Room C). Gợi ý trên banner: move A02 to 09:40–10:00. Lúc đó Lương Bảo Châu và Room C đều trống.

**Lý do Unassigned (A08):** No shared time. Phạm Minh Đức, the only Event Operations interviewer, is available until 11:00, and the applicant is available 11:00–12:00 only. Ứng viên không bị tự động loại.

**Số liệu Screen 3:**

| Ô | Giá trị | Kiểm tra |
|---|---|---|
| Shortlisted Applications | **8** | = số dòng trong bảng |
| Proposed | **5** | A03, A04, A05, A06, A07 |
| Conflict | **2** interviews (1 overlap) | A01, A02 |
| Unassigned | **1** | A08 |
| Footer bảng | 5 Proposed · 2 Conflict · 1 Unassigned | 5 + 2 + 1 = 8 |

**Kiểm tra không trùng:**

- Room A: 09:00, 09:20, 09:40. Room B: 09:00, 09:20. Room C: 09:00, 09:20.
- Ngô Thanh Tâm: 3 buổi, đều trong khung 09:00–10:40. Lương Bảo Châu: 2 buổi, trong 09:00–10:00. Phạm Minh Đức: 2 buổi, trong 09:00–11:00.
- Chỉ có một chỗ trùng là A01/A02, vì cùng ứng viên.

**Approve & Confirm Schedule đang bị chặn.** Trang liệt kê lý do:

1. 2 interviews in Conflict (A01, A02).
2. 1 application Unassigned (A08).
3. 1 application still Pending Review (A12).

Trang tĩnh không kiểm tra được các điều kiện này. Vì vậy ghi nút vào *Not wired yet* trong `PROTOTYPE.md`.

## 7. Đối chiếu với mục *Fix these* của brief

| Lỗi trong ảnh Stitch | Đã sửa trong file này |
|---|---|
| Ngày lệch: đóng đơn Oct 30 (S1) / Nov 5 (S2), phỏng vấn Oct 27 (S3) | Mục 1: một mốc duy nhất Sep 15 → Oct 30 → Nov 7 |
| Tiêu đề Screen 2 ghi "Create Recruitment Campaign · DRAFT MODE" | Tiêu đề là "Application Review" (xem `CLAUDE.md`) |
| Khung chi tiết che danh sách | Quy tắc bố cục trong `CLAUDE.md`: chi tiết đơn đặt cạnh hoặc dưới danh sách, không phủ lên |
| Số đếm Screen 3 không khớp (6 + 1 + 2 = 9, bảng 8 dòng) | Mục 6: 5 + 2 + 1 = 8 = số dòng |
| Conflict 09:20 không trùng với dòng nào | Mục 6: A01 và A02 trùng giờ thật, cùng một ứng viên |
| Trần Gia Huy, Hoàng Thảo Vy vừa là ứng viên vừa là người phỏng vấn | Mục 4: 3 người phỏng vấn khác hẳn. Executive cũng đổi tên, không còn trùng "Minh Anh" |
| Chữ "Verified" | Bỏ hết (mục 2) |
| Footer "© 2025 ClubFlow", Privacy Policy, Terms of Service, Support Center | Footer mới theo `CLAUDE.md` |
