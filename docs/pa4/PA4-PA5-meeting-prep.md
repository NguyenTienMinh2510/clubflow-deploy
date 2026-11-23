# PA#4–PA#5 — Kiến thức cần chuẩn bị và nội dung họp ClubFlow

**Hạn nộp cả hai:** 07/12/2026, 22:00 (UTC+7). **Hạn prep:** 01/12, 22:00. Hoàn thành và nộp PA#3 trước (30/11, 22:00) rồi mới làm prep. Hạn prep không phải lịch họp hay hạn hoàn thành backend.

- [Classroom PA#4 — Back end in Express](https://classroom.google.com/c/ODg3NzU5NzcwNzk5/a/OTAwODAyNjg3NDc1/details) (7%)
- [Classroom PA#5 — Harness and AI dossier](https://classroom.google.com/c/ODg3NzU5NzcwNzk5/a/OTAwODAyNjU4ODQx/details) (5%)

Minh dùng [kịch bản dẫn họp](PA4-PA5-meeting-script.md) và [phần prep cá nhân](PA4-PA5-minh-prep.md). Tài liệu này là bản đọc chung; phân công triển khai bên dưới chỉ là đề xuất.

## 1. Hai bài này làm gì?

- **PA4:** thay mock bằng Express và DB thật, không viết lại React. Các vai Executive, Applicant, Interviewer phải đi đủ C1–C11 trên `client/dist/`; API tự chặn sai quyền/sai nghiệp vụ dù không qua UI. Thầy restart server để xem dữ liệu còn hay không.
- **PA5:** chứng minh nhóm dùng rules, kiểm tra tự động và AI log như thế nào trong lúc làm. Không phải viết nhật ký hồi tưởng thay cho lịch sử Git. Bản build nộp PA5 là bản demo PA6.

## 2. Rubric và những chỗ dễ mất điểm

| PA4 | Điểm | PA5 | Điểm |
|---|---:|---|---:|
| Contract đúng | 15 | Rules và lịch sử thay đổi | 15 |
| R1–R8 | 15 | Gates chạy được và có thể fail | 25 |
| C1–C11 trên API thật | 10 | Self-review từ sự cố có thật | 25 |
| Cấu trúc, DB, seed | 5 | AI log xuyên các mốc | 20 |
| Sign-in, JWT, roles | 10 | Human gates | 10 |
| S1–S5 | 15 | Lịch sử commit harness | 5 |
| Tests | 10 | | |
| Brief và rules | 5 | | |
| AI log | 10 | | |
| Lịch sử commit | 5 | | |

**PA4.** Chấm với Node 22, PostgreSQL 17 hoặc MongoDB 8, offline sau `npm ci --ignore-scripts`. Server phải lên trong 30 giây, `npm test` xong trong 5 phút. Test trên DB rỗng; khi chấm contract, thầy seed lại **trước từng file và từng check**. Test R1–R8/S1–S5 gửi HTTP thật, tên bắt đầu bằng mã rule, có commit đỏ trước code; ca từ chối phải tránh pass giả do route còn thiếu. Contract đổi trước code và ghi `## Changes`. Seed thêm Student B có đơn sẵn và A01 có private note; rà ID mẫu, không mặc định chuỗi PA3 còn nguyên.

**PA5.** Formatter, lint và test chạy cùng lệnh ở local và CI, có bằng chứng từng gate từng đỏ; ảnh Actions cho thấy hơn một mốc và lần đỏ được sửa thành xanh. Self-review cần ít nhất ba sự cố qua hai mốc, một do gate tự động bắt. Không tạo sự cố giả, không viết lại AI log đã nộp, không tắt gate để lấy xanh.

## 3. Nộp những gì?

| Bài | Thành phần chính |
|---|---|
| PA4 | `server/` (lockfile, schema, seed, `.env.example`, test), `docs/api/`, `client/dist/` mới, rules, `BACKEND.md`, prompt thật trong `brief.md`, mục PA4 nối thêm vào `AI-LOG.md`, báo cáo tự chấm theo rubric PA4. |
| PA5 | Final build và tag `final`, rules, cấu hình gates/CI, `HARNESS.md`, `AI-LOG.md` xuyên các mốc, `checks/gates-final.txt` từ bản sạch, `checks/ci-runs.png`, báo cáo tự chấm theo rubric PA5. |

Nộp zip cả thư mục repo có `.git`, không chứa `node_modules`, `.env` hay CV upload; giữ build local. Tài liệu nộp và tên test PA4 viết tiếng Anh theo rubric. Hai bài dùng chung repo nhưng mỗi zip phải có báo cáo tự chấm đúng rubric và tổng điểm khớp tên zip; nhóm cần chốt cách đóng gói.

## 4. Kiến thức nên đọc lướt (không bắt buộc học trước)

- Express: route → middleware xác thực/validate → nghiệp vụ → DB → một error handler, không lộ stack. JWT hết hạn tối đa 24 giờ; quyền lấy từ token và ownership kiểm tra theo bản ghi.
- DB: schema/migration và seed lặp lại; truy vấn tham số hóa, sort/filter theo allowlist. Chỉ dùng `DATABASE_URL`; không cần DB cloud cho bài chấm.
- Multer: PDF tối đa 5 MB, kiểm tra nội dung, tên file do server đặt, lưu ngoài source; tải CV qua route đã kiểm tra quyền.
- Gate và bằng chứng: một lệnh kiểm tra format, một lệnh lint, một lệnh test; lưu link run, commit đỏ/sửa, và mô tả điều con người tự kiểm tra.

## 5. Mỗi người mang gì tới họp

| Người | PA#4: một bản đề xuất, chưa triển khai | PA#5: bằng chứng mang theo |
|---|---|---|
| Anh | 02/03: campaign và setup (C1/C3/C4). Liệt kê route, dữ liệu/constraint, test R1; đề xuất flow Publish và nguồn chuẩn của windows/rooms; cách dựng trạng thái cho từng file từ seed mới. | Rà formatter/lint của client, đề xuất lệnh chạy ở bản sạch và trong CI; tìm sự cố thật từ PA2/PA3 có bằng chứng. |
| Sơn | 04/06: đơn, CV, duyệt đơn, assessment (C5–C7/C10). Đề xuất test R2–R4, phần assessment của R8 và bảo vệ quyền/CV (S4/S5); rà seed Student B, ID đơn mới, ID phỏng vấn và dữ liệu private note. | Tìm bằng chứng chạy test/gate thật và sự cố thật từ PA2/PA3; chỉ ghi link kiểm tra, commit sửa nếu có. |
| Minh | Hạ tầng Express/DB/seed/auth và 05/07 (C2/C8/C9/C11). Đề xuất schema và các khóa chung; R5–R7, kết quả của R8, S1–S3 và phân vai S4/S5; cách chạy offline đúng môi trường chấm. | Rà CI hiện có, lịch sử rules và log; lập danh sách bằng chứng còn thiếu cho HARNESS; mang agenda và bản chia việc để nhóm chốt. |

Mỗi người trả lời ngay trên issue của mình: **(1)** route/rule và các phụ thuộc, **(2)** ca kiểm tra đề xuất kèm trạng thái cần tạo, **(3)** bằng chứng PA5 hoặc ghi rõ thiếu, **(4)** câu hỏi cần nhóm chốt. Không đưa CV thật, secret hoặc chuỗi kết nối thật vào issue/log. Không sửa backend, schema, rubric hay checker trong prep.

Anh [#58](https://github.com/NguyenTienMinh2510/clubflow/issues/58), Sơn [#59](https://github.com/NguyenTienMinh2510/clubflow/issues/59), Minh [#60](https://github.com/NguyenTienMinh2510/clubflow/issues/60).

## 6. Buổi họp

### Agenda đề xuất (30 phút)

1. **5 phút — Chốt đầu vào PA3:** trạng thái #42, contract 01–07, các điểm C3/C4 và lịch/assessment chưa khớp.
2. **10 phút — Chốt nền PA4:** DB và thư viện chạy với `npm ci --ignore-scripts`, schema/seed có chủ, demo accounts gồm Student B, giờ demo qua biến môi trường; mỗi file contract tự chạy từ seed mới, ghi `## Changes` trước khi đổi code.
3. **10 phút — Chia việc và thứ tự:** phân owner cho từng R1–R8/S1–S5; **commit test HTTP đang đỏ rồi mới commit code**; ưu tiên phần chung → resource → kiểm tra contract từng file → C1–C11 trên API thật và kiểm tra dữ liệu sau restart. Chốt ngày review và chạy thử offline theo rubric.
4. **5 phút — Chốt PA5:** owner formatter/lint/test/CI và tài liệu; giữ lịch sử thật (ít nhất ba sự cố qua hai mốc, một do gate tự động bắt), không viết lại log từng nộp. Chốt người tập hợp `HARNESS.md`, `checks/gates-final.txt`, `checks/ci-runs.png`, tag `final` và gói demo PA6.

### Biên bản (điền trong họp)

| Quyết định | Kết luận | Người làm / hạn |
|---|---|---|
| DB, thư viện và owner schema/seed | Chưa chốt | — |
| Contract được dùng và các điểm giao C3/C4/05, 04/06 | Chưa chốt | — |
| Owner R1–R8/S1–S5, người review và cross-check | Chưa chốt | — |
| Lệnh gate/CI và bằng chứng PA5 đã có/thật sự thiếu | Chưa chốt | — |
| Mốc chạy offline, người tạo tag và hai zip | Chưa chốt | — |

## 7. Timeline đề xuất

| Mốc | Đầu ra |
|---|---|
| 30/11, 22:00 | Nộp PA3 trước. |
| 01/12, 22:00 | Mỗi người nộp prep; hẹn họp theo giờ cả nhóm, chưa đặt lịch. |
| 02–03/12 | Đề xuất: chốt sau họp, dựng nền Express/DB/seed/auth và chỉnh contract; commit test đỏ theo resource. |
| 04–05/12 | Đề xuất: merge resource và chạy từng file/check từ seed mới; thử C1–C11 và cross-check. |
| 06/12 | Đề xuất: diễn tập offline, chốt evidence, build, tag và kiểm tra zip. |
| 07/12, 22:00 | Hạn nộp PA4 và PA5; chốt giờ nộp nội bộ sớm hơn trong họp. |

## 8. Task triển khai dự thảo — chưa giao

| Việc | Owner đề xuất | Phụ thuộc / xong khi |
|---|---|---|
| Nền server, schema, seed, auth; kiểm tra S1–S3 | Minh điều phối | Nhóm chốt stack; seed hai lần cùng trạng thái, test offline, JWT bắt buộc secret, truy vấn an toàn và origin đúng. Mỗi owner route vẫn chịu kiểm tra S1 cho phần mình. |
| Campaign và setup 02/03, R1 | Anh | Schema/seed/auth; Publish từ chối thiếu/sai trường, setup là nguồn phòng/window đã chốt. |
| Đơn/CV/assessment 04/06, R2–R4, phần đầu R8, S4/S5 | Sơn | Schema/auth, C4 window IDs và 05 canonical interview ID; test ownership/private note và upload, assessment đúng người sau Confirmed. |
| Lịch/kết quả 05/07, R5–R7, phần cuối R8 | Minh | Setup 03, đơn 04, hợp đồng với 06; xử lý Conflict/Unassigned, Confirm đúng khóa, kết quả/notification theo từng đơn. |
| Harness và tích hợp | Cả nhóm | Minh điều phối; cả ba góp test/log và sự cố thật. Xong khi C1–C11 chạy với API thật, restart giữ dữ liệu, gate có lệnh và bằng chứng, rồi kiểm tra hai gói nộp. |

Sau họp, tạo issue chính thức với người làm, hạn, phụ thuộc, reviewer và tiêu chí nghiệm thu. Không dùng issue prep để đánh dấu xong phần triển khai.

## Phụ lục — tự kiểm tra như thầy chấm

- [ ] Bản sạch: cài trước khi ngắt mạng bằng `npm ci --ignore-scripts`; thử test trên DB rỗng. Seed/start lại trên DB mới; mỗi lần chỉ chạy một file bằng `node tools/contract-check.mjs --only 05-schedule.md` (đổi tên file cho từng lượt).
- [ ] Chạy từng check `BACKEND.md` với seed mới; đi C1–C11 qua build, thử 401 và restart không seed để kiểm tra persistence.
- [ ] Checkout tag `final` ở bản sạch, lưu output gates, đối chiếu ảnh CI và mọi link/commit trong `HARNESS.md`; kiểm tra `.git`, build và báo cáo trong zip.
