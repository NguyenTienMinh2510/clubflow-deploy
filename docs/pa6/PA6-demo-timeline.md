# PA6 — Timeline quay video main flow

Kịch bản theo `PA6-oral-prep.md` §3, mỗi thao tác một dòng. Bước 5–10 đã chạy thật qua API từ seed ở tag `demo` (17/12/2026): làm đúng thứ tự dưới đây thì Confirm thành công. Tên nút, nhãn ô và dữ liệu lấy từ code và seed ở tag `demo` (`f01848f`); bản demo live là tag `demo-2` (`4c00da7`), chỉ đổi màu và hiệu ứng ở client, tên nút và dữ liệu giữ nguyên. Thời gian là ước lượng, chỉnh lại sau lần tập đầu.
Đây là kịch bản nguồn đủ 46 dòng (11:15), không phải thời lượng nộp hay demo. Rubric: video nộp tối đa 4 phút, demo trực tiếp 5 phút (mục *Bản demo live 5 phút*).
Dòng ✱ là thử lỗi, cắt được khi cần ngắn hơn, **trừ 9.3**: dòng này tạo Conflict mà 9.5 Resolve, và main flow của rubric bắt buộc có.

## Trước khi quay (không tính giờ)

- [ ] `git checkout demo-2`
- [ ] `cd server && npm run seed && npm start`
- [ ] `cd client && npm run build && npx vite preview`
- [ ] 4 cửa sổ trình duyệt riêng (profile riêng hoặc ẩn danh), mỗi cửa sổ đăng nhập sẵn:
  - Executive: `exec@clubflow.test / exec-demo`, mở DevTools tab Network
  - studentB: `studentb@clubflow.test / studentb-demo` (Lý Gia Hân, seed đã có A13 Event Operations)
  - int-content: `int-content@clubflow.test / int-content-demo` (Ngô Thanh Tâm)
  - studentA: `studenta@clubflow.test / studenta-demo` (dùng cho thử lỗi 8.2)
- [ ] Cửa sổ studentA: menu **Campaign** → **Apply** ở *Event Operations Coordinator* → điền đủ 3 bước (Next, CV `cv.pdf`, statement, Next, chọn 3 khung giờ) → **dừng, không bấm Submit application**. studentA chưa nộp Event Operations nên lỗi "đã đóng" hiện ra; studentB đã nộp cả 3 vị trí nên chỉ nhận lỗi "already applied".
- [ ] Desktop: `cv.pdf`, một file không phải PDF, một PDF > 5 MB
- [ ] Đồng hồ nghiệp vụ seed: 20/10/2026 10:00 (đơn đang mở, đóng 30/10/2026 23:59; ngày phỏng vấn 07/11/2026, slot 20 phút)

Quay hỏng giữa chừng: `npm run seed` lại, làm lại bước chuẩn bị studentA, quay từ 00:00.

## Timeline

| # | Bắt đầu | Kết thúc | Giây | Cửa sổ | Thao tác cụ thể | Nói |
|---|---|---|---|---|---|---|
| 1.1 | 00:00 | 00:10 | 10 | Executive, studentB, int-content | Lần lượt chỉ 3 cửa sổ: mỗi vai đang ở **Home** của mình, góc phải ghi tên và vai | Minh |
| 1.2 | 00:10 | 00:18 | 8 | studentB | Thanh địa chỉ: giữ host, sửa đường dẫn thành `/executive/applications`, Enter → bị đưa về **Home** của Applicant | Minh |
| 1.3 | 00:18 | 00:34 | 16 | studentB | Bấm **Sign out** (góc phải) → sửa đường dẫn thành `/applicant/applications`, Enter → trang **Sign in** → ô *E-mail* `studentb@clubflow.test`, ô *Password* `studentb-demo` → **Sign in** → về đúng **My applications** | Minh |
| 1.4 | 00:34 | 00:40 | 6 | studentB | Nhấn F5 → vẫn đăng nhập, vẫn ở My applications | Minh |
| 2.1 | 00:40 | 00:52 | 12 | Executive | Menu **Campaign** → *Create recruitment campaign*. Lướt xuống mục **02 Positions** → bấm **Add position** → khối mới hiện ra → bấm **Remove position 4** | Anh |
| 2.2 ✱ | 00:52 | 01:07 | 15 | Executive | Lướt lên mục **01 Campaign details**: ô *Applications close (Vietnam time)* đổi thành 01/09/2026 → **Publish Campaign** → lỗi đỏ ngay dưới ô → trả lại 30/10/2026 23:59 | Anh |
| 2.3 ✱ | 01:07 | 01:20 | 13 | Executive | Xoá hết ô *Campaign name* → **Publish Campaign** → lỗi dưới ô → gõ lại `SAB Recruitment 2026` | Anh |
| 2.4 | 01:20 | 01:40 | 20 | Executive | Bấm **Save as Draft** → dòng trạng thái báo đã lưu nháp → bấm **Preview Campaign** → lướt xuống khung *Campaign preview* → bấm **Publish Campaign** → dòng trạng thái báo đã publish | Anh |
| 3.1 | 01:40 | 01:52 | 12 | Executive | Menu **Setup** → *Interview setup*. Mục **01 Interview configuration**: *Interview date* 07/11/2026, *Slot length (minutes)* 20. Mục **02 Offered windows**: 9 khung 09:00–12:00 | Anh |
| 3.2 | 01:52 | 02:05 | 13 | Executive | Lướt xuống **03 Selected rooms**: Room A, B, C đã tick. **04 Interviewers and availability**: mở Ngô Thanh Tâm → tick *Content Team Specialist*, availability 09:00–10:40 | Anh |
| 3.3 | 02:05 | 02:10 | 5 | Executive | Bấm **Save Interview Setup** | Anh |
| 4.1 | 02:10 | 02:15 | 5 | studentB | Bấm **Sign out** | Anh |
| 4.2 | 02:15 | 02:25 | 10 | studentB | Mở đường dẫn `/campaign` → trang *Recruitment campaign*, lướt qua *Recruitment timeline*, *How to apply* và 3 thẻ vị trí | Anh |
| 4.3 | 02:25 | 02:40 | 15 | studentB | Bấm **Apply** ở thẻ *Content Team Specialist* → chuyển sang **Sign in** → đăng nhập studentB → quay lại form *Apply for a position* | Anh |
| 5.1 ✱ | 02:40 | 02:55 | 15 | studentB | Bước *Your information* (đã điền sẵn) → **Next**. Bước *CV and motivation*: ô *CV (PDF)* chọn file không phải PDF → lỗi dưới ô; chọn PDF > 5 MB → lỗi dưới ô | Sơn |
| 5.2 | 02:55 | 03:25 | 30 | studentB | Ô *CV (PDF)* chọn `cv.pdf`, ô *Motivation statement* gõ 2–3 câu → **Next** → *Interview availability*: bấm **Select all** ở hàng 09:00 **và** hàng 10:00 (6 khung; chỉ hàng 09:00 thì Ngô Thanh Tâm đã kín, A14 bị Unassigned) → **Submit application** → *Application submitted*, mã **A14** | Sơn |
| 5.3 | 03:25 | 03:55 | 30 | studentB | Bấm **Explore other positions** → **Apply** ở *Communications Officer* → **Next** → `cv.pdf` + statement → **Next** → chỉ hàng 09:00 **Select all** → **Submit application** → mã **A15** | Sơn |
| 5.4 | 03:55 | 04:10 | 15 | studentB | Menu **Campaign** → **Apply** ở *Content Team Specialist* lần nữa → hiện *You already applied for this position* → bấm **Open existing application A14** → trang *Application details* | Sơn |
| 6.1 | 04:10 | 04:25 | 15 | studentB | Menu **My applications** → 3 dòng: A13 (Event Operations, seed), A14, A15; hai dòng mới A14, A15 đều Submitted | Sơn |
| 7.1 | 04:25 | 04:35 | 10 | Executive | Menu **Applications** → *Application screening*: chỉ 5 ô *Applications*, *Distinct applicants*, *Pending Review*, *Shortlisted*, *Rejected* | Sơn |
| 7.2 | 04:35 | 04:55 | 20 | Executive | Ô *Search applications* gõ `Lý Gia Hân` → còn 3 đơn → **Clear filters** → *Position* chọn Content Team Specialist → *Screening status* chọn một trạng thái → *Sort by* Submission time, *Sort order* Descending | Sơn |
| 7.3 | 04:55 | 05:10 | 15 | Executive | **Clear filters** → *Page size* 10 → **Next page** → **Previous page** → **Export CSV** | Sơn |
| 7.4 | 05:10 | 05:30 | 20 | Executive | Dòng A14 bấm **View A14** → drawer mở cạnh danh sách: *Statement of purpose*, *Availability (UTC+7)*, bấm **Load CV**. Mục *Internal note* gõ ghi chú → **Save Changes** | Sơn |
| 7.5 | 05:30 | 05:55 | 25 | Executive | **Shortlist Candidate** (A14) → **View A15** → **Shortlist Candidate** → **View A12** → **Reject Candidate** → **View A13** → **Reject Candidate**. Phải xử lý cả A12, A13: còn đơn Submitted thì Confirm trả 409 | Sơn |
| 7.6 | 05:55 | 06:10 | 15 | Executive | Lọc lại theo một vị trí → **Close details** → filter vẫn giữ → F5 → dữ liệu và filter y nguyên | Sơn |
| 8.1 | 06:10 | 06:25 | 15 | Executive | Menu **Campaign** → lướt xuống cuối, mục *Close applications* → **Close Applications** → **Confirm close** → form chuyển read-only | Anh |
| 8.2 ✱ | 06:25 | 06:40 | 15 | studentA | Form Event Operations đã điền sẵn → bấm **Submit application** → *This campaign is not accepting applications.*; dữ liệu đã nhập vẫn còn | Sơn |
| 9.1 | 06:40 | 06:55 | 15 | Executive | Menu **Schedule** → *Interview scheduling*, khung *Create a draft* (ngày, *Earliest start*, *Latest end*, *Slot length* đã điền) → **Generate Draft** → A14 10:00, A15 09:20; số đếm 9 Proposed, 0 Conflict, 1 Unassigned | Minh |
| 9.2 | 06:55 | 07:05 | 10 | Executive | Chỉ dòng **A08 Unassigned**, lý do: *No Event Operations interviewer is free in the windows Hoàng Thảo Vy chose (11:00–12:00).* | Minh |
| 9.3 ✱ | 07:05 | 07:25 | 20 | Executive | Dòng A14 bấm **Edit** → *Start time* 09:20 (giờ của A15) → **Save Changes** → A01, A06, A14, A15 thành **Conflict** (A06 trùng Room A); lý do A14 ghi `same applicant Lý Gia Hân` | Minh |
| 9.4 ✱ | 07:25 | 07:40 | 15 | Executive | Bấm **Continue to schedule confirmation** → **Approve & Confirm Schedule** → 409 *Cannot confirm: A01 … is in Conflict; A06 …; A14 …; A15 …; A08 (Hoàng Thảo Vy) is Unassigned.* → menu **Schedule** quay lại | Minh |
| 9.5 | 07:40 | 07:55 | 15 | Executive | Dòng A14 bấm **Resolve** → *Start time* 10:00, *Interviewer* Ngô Thanh Tâm, *Room* như cũ → **Save Changes** → hết Conflict | Minh |
| 9.6 | 07:55 | 08:15 | 20 | Executive | Menu **Setup** → mục **04**, mở Phạm Minh Đức → availability *End* đổi 11:00 → 12:00 → **Save Interview Setup** | Minh |
| 9.7 | 08:15 | 08:30 | 15 | Executive | Menu **Schedule** → dòng A08 bấm **+ Assign Slot** → *Start time* 11:00, *Interviewer* Phạm Minh Đức, *Room* Room A → **Save Changes** → mọi dòng Proposed | Minh |
| 9.8 | 08:30 | 08:38 | 8 | Executive | Bấm **Export CSV** | Minh |
| 10.1 | 08:38 | 08:48 | 10 | Executive | Bấm **Continue to schedule confirmation** → **Approve & Confirm Schedule** | Minh |
| 10.2 | 08:48 | 09:00 | 12 | Executive | Hiện *The confirmed schedule is read-only.* → menu **Campaign**: form khoá | Minh |
| 11.1 | 09:00 | 09:15 | 15 | studentB | F5 **My applications** → cột *Interview* có giờ và phòng → bấm **View A14** → mục *Interview* | Sơn |
| 12.1 | 09:15 | 09:25 | 10 | int-content | Menu **My interviews** → *My interview schedule*: chỉ các đơn Content được giao cho Ngô Thanh Tâm | Sơn |
| 12.2 | 09:25 | 09:35 | 10 | int-content | Bấm **View interview A14** → mục *Applicant CV* bấm **Load CV** | Sơn |
| 12.3 | 09:35 | 10:00 | 25 | int-content | Ô *Written assessment (required)* gõ nhận xét → *Optional scores (1–5)* chọn điểm → *Recommendation (optional)* chọn Pass → **Submit Assessment** | Sơn |
| 13.1 ✱ | 10:00 | 10:10 | 10 | Executive | Menu **Results** → *Recruitment results* → bấm **Publish Results** khi chưa chọn hết → *Cannot publish: no decision for …* | Minh |
| 13.2 | 10:10 | 10:35 | 25 | Executive | A14 bấm **Pass**, A15 bấm **Fail**, 8 dòng còn lại (A01–A08) bấm Pass hoặc Fail | Minh |
| 13.3 | 10:35 | 10:45 | 10 | Executive | Bấm **Publish Results** → *Results are published and read-only.*, nút Pass/Fail biến mất | Minh |
| 14.1 | 10:45 | 10:57 | 12 | studentB | Menu **Notifications** → 2 thông báo kết quả của A14 và A15 | Minh |
| 14.2 | 10:57 | 11:15 | 18 | studentB | Menu **My applications** → cột *Final result*: A14 Pass, A15 Fail; A13 bị Rejected ở *CV screening* | Minh |

Tổng 675 giây (11:15) cho cả kịch bản nguồn. Bỏ 6 dòng ✱ khác 9.3 (83 giây) còn 592 giây (09:52). Các dòng 7.2–7.4, 9.1–9.2 và 12.3 cộng lại 105 giây.

## Bản demo live 5 phút (29/12)

Rubric cho phần main flow 5 phút, rồi giám khảo hỏi thêm tính năng flow chưa cho thấy. Không thể chạy đủ 46 dòng trong 5 phút, nên chạy **luồng chính** dưới đây; các dòng còn lại để sẵn, làm ngay khi được hỏi (cột F cho biết dòng đó thuộc mục nào).

| Phần | Dòng | Giây trong bản quay 17/12 |
|---|---|---|
| Publish | 2.4 (có Save as Draft) | 13 |
| Trang công khai, Apply → Sign in → form | 4.1–4.3 | 33 |
| Hai đơn A14, A15 | 5.2, 5.3 | 70 |
| Shortlist A14, A15; Reject A12, A13 | 7.5 | 16 |
| Close Applications | 8.1 | 9 |
| Generate, Conflict, Resolve | 9.1, 9.3, 9.5 | 32 |
| A08: availability và + Assign Slot | 9.6, 9.7 | 27 |
| Approve & Confirm | 10.1 | 6 |
| studentB thấy giờ, phòng | 11.1 | 11 |
| Interviewer: lịch, CV, assessment | 12.1–12.3 | 38 |
| Pass/Fail, Publish Results | 13.2, 13.3 | 18 |
| Notification, kết quả | 14.1, 14.2 | 12 |

Cộng 285 giây (4:45) theo tốc độ bản quay tự động; người bấm chậm hơn, nên phải tập bấm giờ. Bước 3 (Interview setup) không đổi dữ liệu so với seed nên có thể để lúc được hỏi (F4).

Làm khi được hỏi: 1.1–1.4 (F2), 2.1–2.3 (F3), 3.1–3.3 (F4), 5.1, 5.4, 8.2 (F5), 6.1 (F6), 7.1–7.4, 7.6 (F7), 9.2, 9.8 (F8), 9.4, 10.2 (F9), 13.1 (F11).
