# ChốtĐơn — PA#2 Responsive Prototype

CSC13008 · 24KTPM1 · PA#2 (3% điểm môn, 100 điểm).

| | |
|---|---|
| **Hạn nộp** | **Thứ Hai 09/11/2026, 22:00.** Trễ dưới 2 giờ: −20% · trễ 2–24 giờ: −50% · trễ hơn 24 giờ: không nhận |
| **Repo** | https://github.com/NguyenTienMinh2510/chotdon (private) |
| **File nộp** | `24127014-24127079-24127233_<điểm tự chấm>.zip`, Minh nộp |
| **Rubric gốc** | `PA2-rubric-responsive-prototype.pdf` (Classroom) |

| Thành viên | MSSV | Trang | Kiểm tra chéo trang của |
|---|---|---|---|
| Phạm Nhựt Anh | 24127014 | `index.html` — Tạo phiên bán | Sơn (`orders.html`) |
| Nguyễn Tiến Minh | 24127079 | `summary.html` — Chốt phiên & tổng hợp + điều phối, gộp file, nộp bài | Anh (`index.html`) |
| Nguyễn Trường Sơn | 24127233 | `orders.html` — Theo dõi & xử lý đơn | Minh (`summary.html`) |

> **Hạn nội bộ: 06/11/2026.** Ba trang, kiểm tra chéo, ảnh chụp và kết quả W3C phải xong và đã push. Các quyết định của buổi họp 30/10 nằm ở [mục 13](#13-quyết-định-đã-chốt-họp-30102026).

---

## Mục lục

1. [PA#2 là gì](#1-pa2-là-gì)
2. [Bắt đầu: việc mỗi người làm một lần](#2-bắt-đầu-việc-mỗi-người-làm-một-lần)
3. [Cấu trúc repo: file nào để làm gì, ai được sửa](#3-cấu-trúc-repo-file-nào-để-làm-gì-ai-được-sửa)
4. [Rubric: 7 tiêu chí và cách đạt điểm](#4-rubric-7-tiêu-chí-và-cách-đạt-điểm)
5. [Quy trình làm một trang](#5-quy-trình-làm-một-trang)
6. [Khung HTML chung](#6-khung-html-chung)
7. [CSS chung và bảng màu](#7-css-chung-và-bảng-màu)
8. [Viết brief](#8-viết-brief)
9. [Ghi AI-LOG](#9-ghi-ai-log)
10. [Git và commit](#10-git-và-commit)
11. [Cách kiểm tra một trang](#11-cách-kiểm-tra-một-trang)
12. [Minh gộp file và nộp bài](#12-minh-gộp-file-và-nộp-bài)
13. [Quyết định đã chốt (họp 30/10/2026)](#13-quyết-định-đã-chốt-họp-30102026)

---

## 1. PA#2 là gì

Biến **3 màn hình PA#1** thành **3 trang HTML + CSS tĩnh**. Ba trang phải:

- bấm qua lại được bằng link tương đối;
- dùng tốt ở **360, 768 và 1280 px**, không có thanh cuộn ngang;
- viết đúng chuẩn HTML (0 lỗi W3C);
- **chạy được khi tắt JavaScript**, vì giảng viên chấm với JavaScript tắt.

Không cần backend, database hay JavaScript.

![Luồng 3 trang](docs/pa2-flow.png)

| # | Trang | Màn PA#1 | Người bán làm gì | Link đi tiếp |
|---|---|---|---|---|
| 1 | `index.html` | `docs/pa1/screen1.png` | Nhập thông tin phiên bán, sản phẩm, giá, giới hạn, nhóm tùy chọn | **Tạo & mở phiên bán** → `orders.html` (submit form) |
| 2 | `orders.html` | `docs/pa1/screen2.png` | Xem số liệu, bảng đơn, chi tiết đơn, xác nhận/từ chối | **Chốt phiên & xem tổng hợp** → `summary.html` |
| 3 | `summary.html` | `docs/pa1/screen3.png` | Xem tổng cần chuẩn bị, phân bổ theo tùy chọn, danh sách người nhận | **Xem lại đơn** → `orders.html`, **Bắt đầu phiên mới** → `index.html` |

**Điểm xuất phát:** `docs/pa1/wireframes/Wireframe.html` (HTML của PA#1). File này chưa dùng nộp được, vì nó:

- gộp cả 3 màn trong 1 file và chuyển màn bằng `<script>`;
- không có thẻ viewport;
- đặt `width` cố định (`1120px`, `1530px`…);
- có 7 chỗ `!important`, 3 thẻ `<h1>`, không có `<footer>`;
- chỉ dùng màu xám.

Mỗi người tách phần màn của mình ra file riêng rồi sửa hết các lỗi trên.

---

## 2. Bắt đầu: việc mỗi người làm một lần

1. Nhận lời mời vào repo (email từ GitHub, hoặc https://github.com/notifications).
2. Cấu hình Git bằng **tên thật** và **email sinh viên**, trước commit đầu tiên:
   ```
   git config --global user.name "Họ Tên Đầy Đủ"
   git config --global user.email "<MSSV>@student.hcmus.edu.vn"
   ```
   - Giảng viên đọc tên và email này trong `.git` của file zip (không xem tài khoản GitHub). Email có MSSV giúp nhận ra ai làm commit nào.
   - Thêm email sinh viên vào GitHub để commit vẫn hiện đúng tài khoản: **GitHub → Settings → Emails → Add email address**, rồi bấm link xác nhận trong hộp thư sinh viên.
   - Kiểm tra: `git config user.email` phải in ra email sinh viên.
3. Clone repo về:
   ```
   git clone https://github.com/NguyenTienMinh2510/chotdon.git
   cd chotdon
   ```
   Cả nhóm commit thẳng lên `main`, không tạo nhánh. Mỗi người chỉ sửa file của mình nên gần như không bị xung đột.
4. Đọc `CLAUDE.md`. Công cụ AI (Claude Code, Codex, Cursor…) tự đọc file này, nhưng mình cũng phải biết luật.
5. Mở file của mình: `brief/brief-<MSSV>.md` và `ai-log/AI-LOG-<MSSV>.md`.
6. Tập các thao tác ở [mục 11](#11-cách-kiểm-tra-một-trang) trên một trang bất kỳ.

---

## 3. Cấu trúc repo: file nào để làm gì, ai được sửa

```
chotdon/
├── README.md                    ← file này
├── CLAUDE.md                    ← luật cho AI và cả nhóm (rules file)
├── index.html                   ← Anh        (chưa có)
├── orders.html                  ← Sơn        (chưa có)
├── summary.html                 ← Minh       (chưa có)
├── css/
│   ├── style.css                ← CSS chung, chỉ Minh sửa
│   └── index.css / orders.css / summary.css   ← CSS riêng từng trang (nếu cần)
├── brief/
│   ├── brief-24127014.md        ← prompt của Anh
│   ├── brief-24127079.md        ← prompt của Minh
│   └── brief-24127233.md        ← prompt của Sơn
├── ai-log/
│   ├── AI-LOG-24127014.md       ← log của Anh
│   ├── AI-LOG-24127079.md       ← log của Minh + quyết định nhóm
│   └── AI-LOG-24127233.md       ← log của Sơn
├── brief.md                     ← Minh gộp từ brief/ khi nộp (chưa có)
├── AI-LOG.md                    ← Minh gộp từ ai-log/ khi nộp (chưa có)
├── PROTOTYPE.md                 ← mô tả prototype, 6 mục bắt buộc
├── SELF_ASSESSMENT_REPORT.md    ← tự chấm 7 tiêu chí
├── docs/
│   ├── sample-data.md           ← dữ liệu mẫu chung cho 3 trang
│   ├── pa2-flow.png             ← sơ đồ luồng 3 trang
│   └── pa1/                     ← PA#1 như đã nộp: screen1–3.png, wireframes/, PROPOSAL.md, AI-LOG.md, SELF_ASSESSMENT_REPORT.md
├── screenshots/                 ← 9 ảnh full trang, JS tắt
└── checks/                      ← kết quả W3C của 3 trang
```

| File / thư mục | Để làm gì | Ai sửa | Được làm | Không được làm | Nộp? |
|---|---|---|---|---|---|
| `README.md` | Hướng dẫn chung | Minh | Hỏi khi chưa rõ | Tự sửa | Có (không bắt buộc) |
| `CLAUDE.md` | Luật cho AI: stack, Always/Never, Git | Minh, sau khi nhóm đồng ý | Đề xuất sửa trong nhóm chat | Tự sửa; xóa luật để AI “dễ làm” | **Bắt buộc** (tiêu chí 5) |
| `index.html` / `orders.html` / `summary.html` | 3 trang | Người phụ trách trang | Sửa trang của mình | Sửa trang người khác | **Bắt buộc** |
| `css/style.css` | Biến màu, spacing, cỡ chữ, header, nút, form, bảng, badge | Chỉ Minh | Dùng class và biến có sẵn | Sửa trực tiếp; thêm `!important` | **Bắt buộc** |
| `css/<trang>.css` | Style riêng của 1 trang | Người phụ trách trang | Dùng `var(--space-*)`, `var(--color-*)` | Số khoảng cách tùy ý, mã màu hex mới, `!important`, `width` cố định | Có |
| `brief/brief-<MSSV>.md` | Nguyên văn prompt mình gửi AI | Chính người đó | Dán prompt ngay khi gửi | Tóm tắt lại, viết bù, sửa của người khác | Có (nguồn của `brief.md`) |
| `ai-log/AI-LOG-<MSSV>.md` | Nhật ký làm việc với AI, theo phase | Chính người đó | Thêm entry sau mỗi lần dùng AI | Bịa check/commit; sửa log người khác | Có (nguồn của `AI-LOG.md`) |
| `brief.md` (gốc) | Bản gộp 3 brief | Minh, khi nộp | — | Tạo trước khi gộp | **Bắt buộc** (tiêu chí 5) |
| `AI-LOG.md` (gốc) | Bản gộp 3 log | Minh, khi nộp | — | Tạo trước khi gộp | **Bắt buộc** (tiêu chí 6) |
| `PROTOTYPE.md` | Team, cách mở, Screens, Changed since PA#1, Not wired yet, CSS | Minh gộp; mỗi người gửi phần trang mình | Gửi Minh dòng Screens/Changed/Not wired của trang mình | Ghi “Nothing changed” khi có thay đổi | **Bắt buộc** |
| `SELF_ASSESSMENT_REPORT.md` | 7 tiêu chí, điểm tự chấm, bằng chứng | Minh soạn, cả nhóm duyệt | Góp ý điểm | Khai điểm không có bằng chứng | **Bắt buộc** (thiếu: −10) |
| `docs/sample-data.md` | Cửa hàng, phiên, sản phẩm, 8 đơn, mọi con số của 3 trang | Minh | Dùng đúng số liệu trong file | Tự bịa số liệu khác trên trang | Có |
| `docs/pa1/` | PA#1 nguyên bản để so sánh | Không ai | Đọc, copy phần HTML sang trang mới | Sửa | **Bắt buộc** |
| `screenshots/` | `<trang>-360.png`, `-768.png`, `-1280.png` | Mỗi người 3 ảnh trang mình | Chụp full trang, JS tắt | Chụp khi JS bật; ảnh không khớp trang thật | **Bắt buộc** (9 ảnh) |
| `checks/` | `validator-<trang>.png` hoặc `.txt` | Mỗi người cho trang mình | W3C bằng *File upload* | Dùng kết quả cũ sau khi đã sửa trang | **Bắt buộc** |
| `PA2-checklist.*`, `PA2-meeting-prep.*`, `task_plan.md`, `findings.md`, `progress.md` | Tài liệu nội bộ của Minh | Minh | — | Commit lên repo (đã có trong `.gitignore`) | Không |

**Viết bằng tiếng Anh:** `PROTOTYPE.md`, `brief.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`, cùng các file trong `brief/` và `ai-log/`. Riêng prompt tiếng Việt thì dán nguyên văn tiếng Việt.

**Chữ trên trang web:** tiếng Việt.

---

## 4. Rubric: 7 tiêu chí và cách đạt điểm

**Cách chấm:** giảng viên chạy một script mở từng trang **từ thư mục** (double-click, không chạy server), **tắt JavaScript**, ở **360, 768, 1280 px**. Script kiểm tra:

- link có mở đúng file không;
- có cuộn ngang không, có nội dung bị cắt ở mép phải không;
- có thẻ viewport không;
- chiều cao nút và link ở 360 px;
- cỡ chữ, độ tương phản, landmark, heading, label, `alt`.

Giảng viên tự chạy W3C cho từng trang. Ảnh trong `screenshots/` và `checks/` chỉ để chứng minh nhóm đã tự kiểm tra; **nếu khác với kết quả giảng viên chạy, kết quả của giảng viên được tính**.

| # | Tiêu chí | Điểm | Mức cao nhất trông như thế nào | Mất điểm khi | Bằng chứng |
|---|---|---|---|---|---|
| 1 | Ba trang liên kết, truy về PA#1 | 20 | 3 trang đúng thứ tự, bắt đầu từ `index.html`. Mọi nút/link trên luồng chính mở đúng trang khi mở trực tiếp từ thư mục. Không link nào trỏ tới `#` hay file không tồn tại. *Changed since PA#1* liệt kê mọi khác biệt kèm lý do, và trang đúng như đã ghi | Một link chính hỏng hoặc trỏ tới `#`, hoặc có khác biệt không giải thích (11–16). Link dạng `/page.html` (5–10). Dùng template có sẵn (0–4) | 3 trang, `PROTOTYPE.md`, `docs/pa1/` |
| 2 | Responsive 360 / 768 / 1280 | **25** | Không cuộn ngang, không bị cắt hay đè. Chữ đọc được không cần zoom. Nút/link đứng riêng ≥ 44 px ở 360. Mục dài tự xuống dòng. **Bố cục đổi theo màn hình** (1 cột ở 360, nhiều cột ở 1280). 9 ảnh khớp trang thật | Có 1–2 lỗi nhỏ: cuộn ngang nhẹ, nút < 44 px, ảnh tràn (15–21). Một độ rộng hỏng trên nhiều trang (7–14) | `screenshots/` |
| 3 | HTML ngữ nghĩa, hợp lệ | 20 | 0 lỗi W3C (warning thì được). Có `header`, `nav`, `main`, `footer`. Đúng 1 `h1`, heading không nhảy cấp. Hành động dùng `<button>`, chuyển trang dùng `<a href>` (hoặc submit form có `action`). Mọi input có `<label>` hiện trên màn hình. Mọi ảnh có `alt` | 0 lỗi nhưng có 1–2 lỗi ngữ nghĩa: nhảy cấp heading, `<div>` làm nút, chỉ có placeholder, thiếu `alt` (11–16). Có lỗi W3C hoặc toàn `<div>` (5–10) | `checks/` |
| 4 | Thiết kế kiểm tra được | 10 | Một thang spacing dùng xuyên suốt, chỉ vài giá trị ngoài thang. Chữ nội dung ≥ 16 px. Chữ và nút có tương phản ≥ 4.5:1. Tối đa 1 framework. Không `!important` trong CSS của nhóm. Mỗi trang có **một thứ quan trọng nhất** rõ ràng | Hai điều trên bị vi phạm: số tùy tiện, chữ xám không đủ tương phản, framework thứ hai chỉ để lấy icon (5–8) | `css/`, [mục 7](#7-css-chung-và-bảng-màu) |
| 5 | Brief và rules file | 10 | `brief.md` là **nguyên văn** prompt đã gửi. Brief đưa ảnh PA#1 cho AI và nêu đủ ràng buộc: CSS và spacing, mobile first và breakpoint, không width cố định, không thêm dependency hay JS framework, quy tắc ngữ nghĩa, link tương đối. Brief nói rõ thế nào là xong (3 độ rộng, W3C, Accessibility pane). Rules file ghi stack và danh sách “never” | Thiếu 2–3 ràng buộc, hoặc không có rules file (5–8). Brief chỉ một dòng (1–4) | `brief.md`, `CLAUDE.md` |
| 6 | `AI-LOG.md` | 10 | Mỗi trang hoặc việc có 1 entry, ghi công cụ và yêu cầu. **Có ít nhất 1 entry** ghi AI sai gì, **check nào phát hiện**, và đã bảo AI sửa ra sao. Đủ cụ thể để tìm được commit | Changed/Rejected ghi “none” hết hoặc chung chung (5–8). Chỉ 1 entry cho cả bài, hoặc viết bù (1–4) | `AI-LOG.md` |
| 7 | Lịch sử commit | 5 | Commit đầu tiên là rules file (✅ `8563eed`). Ít nhất 1 commit cho mỗi trang, 1 commit cho responsive pass. Message nói rõ đã đổi gì | Một commit gộp nhiều trang, hoặc message chỉ ghi “update” (2–4). Zip không có `.git` (0–1) | `git log` |

**Tự chấm và điều chỉnh trung thực:** nhóm tự chấm trong `SELF_ASSESSMENT_REPORT.md`. Giảng viên lấy *điểm tự chấm − điểm thật* để điều chỉnh:

| Chênh lệch | Điều chỉnh |
|---|---|
| Trong ±10 | Không trừ |
| +11 đến +20 | −3 |
| +21 đến +30 | −6 |
| Trên +30 | −10 |
| −21 trở xuống | −3 |
| Không có file | −10 |

Tiêu chí nào khai điểm mà không có dòng bằng chứng thì bị coi là khai nhưng không làm. → Chỉ tự chấm **sau khi** đã chạy đủ các check ở mục 11.

**Lưu ý thêm:**
- Làm thêm trang không được thêm điểm.
- Giảng viên có thể hỏi bất kỳ dòng code nào, kể cả dòng do AI viết. Chỉ cần giải thích được dòng đó làm gì và mình đã kiểm tra nó thế nào.
- PA#3 sẽ làm lại 3 trang này bằng React.

---

## 5. Quy trình làm một trang

1. Kéo bản mới nhất về: `git pull --rebase`.
2. Mở `docs/pa1/screenN.png`, phần màn đó trong `docs/pa1/wireframes/Wireframe.html`, và `docs/sample-data.md`.
3. Gửi prompt cho AI theo [mục 8](#8-viết-brief), **dán ngay** prompt vào `brief/brief-<MSSV>.md`.
4. Mở trang bằng double-click, tắt JavaScript, kiểm tra theo [mục 11](#11-cách-kiểm-tra-một-trang).
5. AI làm sai chỗ nào thì ghi vào mục **Rejected** trong `ai-log/AI-LOG-<MSSV>.md`, rồi bảo AI sửa.
6. Commit **chỉ file của mình**:
   ```
   git add orders.html css/orders.css brief/brief-24127233.md ai-log/AI-LOG-24127233.md
   git commit -m "feat(orders): add order table and four stat cards"
   git pull --rebase
   git push
   ```
7. Báo người kiểm tra chéo. Người kiểm tra `git pull`, chạy lại mục 11, gửi lỗi vào nhóm chat.
8. Sửa xong các lỗi thì làm **responsive pass**, commit riêng: `style(orders): responsive pass for 360/768/1280`.
9. Chụp 3 ảnh vào `screenshots/` và lưu kết quả W3C vào `checks/`, commit riêng: `docs(screenshots): add orders at 360/768/1280`.
10. Gửi Minh dòng *Screens*, *Changed since PA#1* và *Not wired yet* của trang mình (tiếng Anh). **Mọi chỗ trang khác wireframe PA#1** (bố cục, màu, chữ, thêm/bớt khối, đổi cách hiển thị) đều phải có 1 dòng *Changed since PA#1* kèm lý do.

Tất cả xong **trước 06/11/2026**.

---

## 6. Khung HTML chung

Cả 3 trang dùng chung khung này, để header, thanh bước và footer giống nhau.

Thanh bước:
- bước **đã qua** là link;
- bước **hiện tại** là `<span aria-current="page">`;
- bước **chưa tới** là `<span>`.

Ví dụ dưới đây là `orders.html` (bước 2):

```html
<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Theo dõi đơn hàng — ChốtĐơn</title>
  <link rel="stylesheet" href="css/style.css">
  <link rel="stylesheet" href="css/orders.css">   <!-- chỉ khi trang có CSS riêng -->
</head>
<body>
  <header class="site-header">
    <div class="container site-header__inner">
      <a class="brand" href="index.html">ChốtĐơn</a>
      <nav aria-label="Các bước của phiên bán">
        <ol class="steps">
          <li><a href="index.html">Tạo phiên</a></li>
          <li><span aria-current="page">Theo dõi đơn</span></li>
          <li><span>Chốt phiên</span></li>
        </ol>
      </nav>
    </div>
  </header>

  <main class="container">
    <h1>Theo dõi và xử lý đơn hàng</h1>
    <!-- nội dung trang: h2 cho từng khối, h3 bên trong h2 -->
  </main>

  <footer class="site-footer">
    <div class="container">
      <p>ChốtĐơn · Prototype tĩnh PA#2 — dữ liệu minh họa.</p>
    </div>
  </footer>
</body>
</html>
```

Thanh bước ở từng trang:

| Trang | Bước 1 | Bước 2 | Bước 3 |
|---|---|---|---|
| `index.html` | `<span aria-current="page">` | `<span>` | `<span>` |
| `orders.html` | link `index.html` | `<span aria-current="page">` | `<span>` |
| `summary.html` | link `index.html` | link `orders.html` | `<span aria-current="page">` |

**Menu bên trái của PA#1: bỏ** (đã chốt). Thanh bước trên header là điều hướng duy nhất. Ghi vào *Changed since PA#1*.

---

## 7. CSS chung và bảng màu

**Stack:** CSS thuần, không framework, không build, không cần mạng.

**Breakpoints:** mobile first, `min-width: 768px` và `min-width: 1024px`. Vẫn phải kiểm tra đủ 360 / 768 / 1280.

### Spacing — chỉ dùng các biến này cho `margin`, `padding`, `gap`

| Biến | `--space-1` | `--space-2` | `--space-3` | `--space-4` | `--space-5` | `--space-6` | `--space-7` | `--space-8` |
|---|---|---|---|---|---|---|---|---|
| Giá trị | 4px | 8px | 12px | 16px | 24px | 32px | 48px | 64px |

### Chữ

- Chữ nội dung 16 px (`--text-base`), line-height 1.5.
- Heading ở 360 px: `h1` 24, `h2` 20, `h3` 18 px.
- Heading từ 768 px: `h1` 32, `h2` 24, `h3` 20 px.
- Font hệ thống (`system-ui`), hiện đủ dấu tiếng Việt và không cần tải gì.

### Bảng màu

Thang xám của PA#1 cộng thêm 1 màu xanh chính và 4 màu trạng thái. Tỷ lệ tương phản tính bằng công thức WCAG, tất cả đều ≥ 4.5:1.

| Biến | Màu | Dùng cho | Tương phản |
|---|---|---|---|
| `--color-text` | `#0f172a` | Chữ chính | 17.85 trên trắng |
| `--color-muted` | `#475569` | Chữ phụ, footer | 7.58 trên trắng · 6.92 trên `--color-subtle` |
| `--color-primary` | `#1d4ed8` | Link, nút chính, bước hiện tại | 6.70 trên trắng; chữ trắng trên nền này 6.70 |
| `--color-primary-hover` | `#1e40af` | Hover | chữ trắng 8.72 |
| `--color-danger` | `#b91c1c` | Nút nguy hiểm (Từ chối) | chữ trắng 6.47 |
| `--color-bg` / `--color-surface` / `--color-subtle` | `#f8fafc` / `#ffffff` / `#f1f5f9` | Nền trang / thẻ, bảng / footer, đầu bảng | — |
| `--color-border` | `#cbd5e1` | Đường kẻ trang trí, **không dùng cho chữ** | — |
| `--color-border-strong` | `#64748b` | Viền ô nhập | 4.76 trên trắng |
| `.badge--success` | `#166534` trên `#dcfce7` | Đã xác nhận, Đã thanh toán | 6.49 |
| `.badge--warning` | `#92400e` trên `#fef3c7` | Chờ xác nhận, Chờ duyệt giá | 6.37 |
| `.badge--danger` | `#991b1b` trên `#fee2e2` | Từ chối | 6.80 |
| `.badge--info` | `#1e40af` trên `#dbeafe` | Đang mở, thông tin | 7.15 |
| `.badge` (mặc định) | `#334155` trên `#f1f5f9` | Chưa thanh toán | 9.45 |

Badge luôn có chữ trạng thái. Màu chỉ là gợi ý thêm, không được để màu tự nói nghĩa.

### Class có sẵn trong `css/style.css`

| Class / phần tử | Dùng cho |
|---|---|
| `.container` | Khung nội dung, tự co theo màn hình, tối đa 1200 px |
| `.site-header`, `.site-header__inner`, `.brand`, `.steps`, `.nav-list` | Header, thanh bước, menu (đã cao 44 px) |
| `.site-footer` | Footer |
| `.grid` + `.grid--2` / `.grid--3` / `.grid--4` | 1 cột ở 360 → 2 cột từ 768 → 3–4 cột từ 1024 (ví dụ 4 ô số liệu) |
| `.layout-split` | 1 cột ở 360 → 2 cột (3:2) từ 1024 (ví dụ form + xem trước) |
| `.stack` | Khoảng cách đều giữa các khối con |
| `.card`, `.stat__label`, `.stat__value` | Thẻ, ô số liệu |
| `.btn`, `.btn--primary`, `.btn--danger`, `.btn--block`, `.actions` | Nút và link trông như nút (cao ≥ 44 px). **Mỗi trang chỉ 1 `.btn--primary`** |
| `.field`, `.field__hint`, `.choice`, `fieldset`, `legend` | Form: label + ô nhập, gợi ý, radio/checkbox |
| `.table-wrap` (+ `role="region" aria-label="…" tabindex="0"`) | Bọc bảng để chỉ bảng cuộn ở 360 px |
| `.num` | Cột số, căn phải |
| `.badge`, `.badge--success/warning/danger/info` | Trạng thái đơn và thanh toán |
| `details` / `summary` | Chi tiết đơn, mở/đóng được không cần JavaScript |
| `.visually-hidden` | Chữ chỉ dành cho trình đọc màn hình |

**Cần thêm biến hoặc class chung?** Nhắn Minh. Không tự sửa `css/style.css`.

---

## 8. Viết brief

`brief.md` phải là **nguyên văn** những gì đã gửi cho AI, không phải bản tóm tắt viết sau. Prompt làm trang nên có đủ các ý dưới đây; thiếu ý nào thì AI thường làm sai ý đó, và rubric tiêu chí 5 cũng kiểm tra đúng các ý này:

- [ ] **Đưa tài liệu cho AI:** ảnh `docs/pa1/screenN.png`, phần màn tương ứng trong `Wireframe.html`, `CLAUDE.md`, `css/style.css`, khung HTML ở mục 6.
- [ ] **Phạm vi:** chỉ làm `<trang>.html` (và `css/<trang>.css`), không sửa file khác.
- [ ] **CSS:** CSS thuần, dùng class và biến có sẵn, spacing chỉ dùng `--space-*`, không `!important`, không thêm framework hay dependency, không JavaScript framework.
- [ ] **Responsive:** mobile first, breakpoint 768 / 1024, không `width` cố định, không `overflow-x: hidden`; mục dài phải xuống dòng; nút/link ≥ 44 px.
- [ ] **Ngữ nghĩa:** `header/nav/main/footer`, 1 `h1`, không nhảy cấp heading; `<button>` cho hành động, `<a href>` cho chuyển trang; `<label for>` cho mọi ô nhập; `alt` cho ảnh; bảng trong `.table-wrap`.
- [ ] **Link:** link tương đối tới đúng file (`orders.html`), không dùng `#`, không dùng `onclick`.
- [ ] **Dữ liệu:** dùng đúng `docs/sample-data.md` (tiếng Việt, đã có mục rất dài).
- [ ] **Tắt JS:** mọi nội dung phải hiện khi tắt JavaScript.
- [ ] **Thế nào là xong:** kiểm tra 360 / 768 / 1280 với JS tắt, 3 lệnh Console ở mục 11 cho kết quả đúng, W3C 0 errors, Accessibility pane đúng.

Mỗi prompt ghi kèm: ngày, công cụ, file đã đưa cho AI.

---

## 9. Ghi AI-LOG

Mỗi người ghi vào `ai-log/AI-LOG-<MSSV>.md`, dưới **đúng phase**:

| Phase | Nội dung |
|---|---|
| 1 | Đọc đề, xem lại PA#1, chuẩn bị họp |
| 2 | Rules, brief, repo, thiết kế chung |
| 3 | Làm 3 trang và link |
| 4 | Responsive, HTML ngữ nghĩa, W3C |
| 5 | Ghép trang, kiểm tra chéo, thu bằng chứng |
| 6 | Tự chấm, nộp bài |

Mã entry: `P<phase>-<MSSV>-<số>`, ví dụ `P3-24127233-01`.

Mỗi entry gồm các trường: **Date / Time, Tool, Asked for** (kèm số prompt trong brief), **Kept, Changed, Rejected, By hand, Checks, Commit**.

- Giảng viên đọc **Changed** và **Rejected** trước tiên.
- Cả bài phải có ít nhất 1 entry ghi: AI sai gì, **check nào phát hiện**, đã bảo AI sửa thế nào. Ví dụ: *"At 360 px the order table made the page scroll sideways (Console line printed `true`); asked to wrap only the table in `.table-wrap`."*
- Ghi **ngay sau khi làm**. Log viết bù cuối kỳ bị chấm 1–4 điểm.
- Việc tự làm không dùng AI thì ghi `Tool: none`.
- Quyết định của nhóm do Minh ghi trong log của Minh, ở mục *Group decisions* của từng phase.

---

## 10. Git và commit

- **Nhánh:** cả nhóm commit thẳng lên `main`. Trước khi push luôn chạy `git pull --rebase`. Lệnh này chỉ sắp lại các commit **chưa push** của mình lên trên, không đụng lịch sử đã push. Nếu rebase dừng vì xung đột thì không làm gì thêm, báo Minh.
- **Message theo Conventional Commits, viết tiếng Anh:** `<type>(<scope>): <đã đổi gì>`

| type | Khi nào | Ví dụ |
|---|---|---|
| `feat` | Thêm nội dung hoặc tính năng cho trang | `feat(index): add create-session form with labelled inputs` |
| `fix` | Sửa lỗi: link, W3C, cuộn ngang | `fix(orders): wrap order table for 360px` |
| `style` | CSS, bố cục, responsive pass | `style(summary): responsive pass for 360/768/1280` |
| `docs` | File `.md`, ảnh chụp, kết quả check | `docs(log): add P3-24127014-01` |
| `chore` | Cấu hình | `chore: ignore editor files` |

Scope: `index`, `orders`, `summary`, `css`, `brief`, `log`, `prototype`, `screenshots`, `checks`.

**Quy tắc:**
1. Mỗi commit chỉ chứa 1 trang. Responsive pass của mỗi trang là 1 commit riêng.
2. Không `git add .`. Chỉ add đúng file mình sửa.
3. Không `--amend`, không `rebase` commit đã push, không `push --force`. Không sửa lịch sử.
4. Commit bằng tên thật trên máy mình. Không commit hộ người khác.
5. Message không được chỉ ghi “update” hay “fix”.

**Lỡ commit với tên sai** mà chưa push: `git commit --amend --reset-author --no-edit`.

---

## 11. Cách kiểm tra một trang

Dùng Chrome hoặc Edge, mở file bằng **double-click** (không chạy server).

1. **Tắt JavaScript:** `F12` → `Ctrl+Shift+P` → gõ `Disable JavaScript` → Enter → `F5`.
2. **Đặt độ rộng:** `Ctrl+Shift+M` → chọn *Responsive* → nhập `360`, rồi `768`, rồi `1280`.
3. **Chạy 3 lệnh trong tab Console**, ở mỗi độ rộng:
   ```js
   document.documentElement.scrollWidth > document.documentElement.clientWidth
   ```
   → phải ra `false` (không cuộn ngang).
   ```js
   document.documentElement.clientWidth
   ```
   → phải ra đúng độ rộng vừa đặt. Ra `980` là thiếu thẻ viewport.
   ```js
   [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth)
   ```
   → phải ra `[]`. Phần tử nằm trong `.table-wrap` thì được phép.
4. **Kiểm tra bằng mắt ở 360 px:**
   - nút/link đứng riêng cao ≥ 44 px (Inspect → Computed → `height`);
   - tên dài tự xuống dòng;
   - không có gì bị đè hay bị cắt.
5. **So 360 với 1280:** bố cục phải khác nhau.
6. **Bấm mọi link trên luồng chính:** phải mở đúng trang.
7. **W3C:**
   - vào https://validator.w3.org/nu/ → *File upload* → chọn file trang;
   - phải ra **0 errors**;
   - lưu kết quả thành `checks/validator-<trang>.png`.
8. **Accessibility:** DevTools → Elements → tab Accessibility.
   - nút có role `button`, link có role `link`;
   - ô nhập có tên lấy từ label; bấm vào chữ label thì con trỏ nhảy vào ô;
   - đúng 1 `h1`.
9. **Tương phản:** Inspect phần chữ → bấm ô màu cạnh `color` → *Contrast ratio* phải ≥ 4.5.
10. **Chụp ảnh nộp:** vẫn tắt JS, đặt độ rộng → `⋮` trên thanh device toolbar → *Capture full size screenshot* → lưu `screenshots/<trang>-<độ rộng>.png`.

---

## 12. Minh gộp file và nộp bài

1. `git pull`, kiểm tra lại luồng 1 → 2 → 3 → 2 → 1 với JS tắt.
2. Gộp `brief/` thành `brief.md`: sắp prompt của 3 người theo thời gian, mỗi prompt ghi rõ tên người gửi.
3. Gộp `ai-log/` thành `AI-LOG.md`:
   - gộp theo từng phase; trong mỗi phase, xếp entry của Anh → Minh → Sơn, rồi tới *Group decisions*;
   - giữ nguyên chữ và mã entry của từng người.
4. Điền đủ 6 mục `PROTOTYPE.md` từ phần các bạn gửi. Xóa hết chữ “proposed”/“planned”.
5. Soạn `SELF_ASSESSMENT_REPORT.md`: 7 dòng có bằng chứng và mục *what we did not manage*. Họp chốt điểm với cả nhóm.
6. Kiểm tra `git log`: commit đầu là `CLAUDE.md`, mỗi trang có commit riêng, có commit responsive pass, tên người commit đúng.
7. Clone repo ra một thư mục mới đặt tên `24127014-24127079-24127233_<điểm>`, rồi zip **cả thư mục đó**.
   - Thư mục clone có `.git` và không có các file nội bộ.
   - **Không** dùng *Download ZIP* của GitHub (file tải về không có `.git`).
8. Giải nén thử ra chỗ khác: mở `index.html` chạy được, có `.git`, đủ 9 ảnh, đủ 3 kết quả W3C.
9. Nộp từ tài khoản `24127079@student.hcmus.edu.vn`. Nộp thử ngày 08/11, bản cuối **trước 22:00 ngày 09/11**.

---

## 13. Quyết định đã chốt (họp 30/10/2026)

| Chủ đề | Quyết định |
|---|---|
| CSS | CSS thuần, `css/style.css` chung + `css/<trang>.css` riêng nếu cần. Không framework |
| Breakpoints | 768 px và 1024 px (vẫn kiểm tra ở 360 / 768 / 1280) |
| Bảng màu | Giữ bảng ở mục 7 |
| Phân công | Anh `index.html`, Sơn `orders.html`, Minh `summary.html` |
| Kiểm tra chéo | Anh → `orders.html`, Sơn → `summary.html`, Minh → `index.html` |
| Git | Commit thẳng lên `main`, `git pull --rebase` trước khi push, không tạo nhánh |
| Menu trái PA#1 | Bỏ. Chỉ giữ thanh bước trên header |
| Chi tiết đơn | `<details>/<summary>` |
| Khách tra cứu đơn | Giữ nút, ghi *Not wired yet* |
| Dữ liệu mẫu | `docs/sample-data.md` (lấy từ PA#1, thêm 8 đơn mẫu) |
| Hạn nội bộ | **06/11/2026:** 3 trang, kiểm tra chéo, 9 ảnh, 3 kết quả W3C xong và đã push |
| Gộp file và nộp | Minh: gộp `brief/` và `ai-log/`, `PROTOTYPE.md`, `SELF_ASSESSMENT_REPORT.md` (07–08/11), nộp trước 22:00 ngày 09/11 |
