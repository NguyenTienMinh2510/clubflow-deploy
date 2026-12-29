# ClubFlow

Đồ án cuối kỳ môn CSC13008 (Phát triển ứng dụng web) · lớp 24KTPM1 · HK1 2026–27.

ClubFlow giúp một câu lạc bộ chạy một đợt tuyển thành viên trong một quy trình: Executive tạo chiến dịch và vị trí, sinh viên nộp đơn kèm CV, Executive duyệt CV và xếp lịch phỏng vấn, Interviewer đánh giá, rồi kết quả được công bố cho từng đơn. Đề gốc: `docs/clubflow/ClubFlow-final-project-brief.pdf`.

| | |
|---|---|
| **Thành viên** | Phạm Nhựt Anh — 24127014 · Nguyễn Tiến Minh — 24127079 (điều phối) · Nguyễn Trường Sơn — 24127233 |
| **Repo gốc của môn học** | https://github.com/NguyenTienMinh2510/clubflow (issue, PR và mã commit trong tài liệu trỏ về đây) |
| **Giao việc** | GitHub issues + project board của repo |
| **Rules cho người và assistant** | `CLAUDE.md` (Codex đọc `AGENTS.md`, file này trỏ về `CLAUDE.md`) |

## Mục lục

1. [Các mốc (milestone)](#1-các-mốc-milestone)
2. [Cấu trúc repo](#2-cấu-trúc-repo)
3. [Cài đặt một lần](#3-cài-đặt-một-lần)
4. [Chạy dự án](#4-chạy-dự-án)
5. [Quy trình làm một task](#5-quy-trình-làm-một-task)
6. [Git và commit](#6-git-và-commit)
7. [Brief và AI-LOG](#7-brief-và-ai-log)
8. [Ai sửa file nào](#8-ai-sửa-file-nào)
9. [Quyết định của nhóm](#9-quyết-định-của-nhóm)
10. [Deploy](#10-deploy)

## 1. Các mốc (milestone)

Mỗi mốc có rubric, kế hoạch và danh sách task trong `docs/pa<N>/`. Rubric của mốc hiện tại chính là đề bài của mốc đó.

| Mốc | Nội dung | Hạn | Trạng thái | Ở đâu trong repo |
|---|---|---|---|---|
| PA#1 | Đề xuất sản phẩm (đề ClubFlow do nhóm khác thắng bình chọn) | — | Xong | `docs/pa1/` (3 màn hình gốc của brief) |
| PA#2 | Prototype tĩnh responsive: 3 màn của Executive | 09/11/2026 | Đã nộp (`bc789d6`) | Đã xoá khỏi `main`; xem lại bằng `git show bc789d6:<file>` |
| **PA#3** | **Front end React cho cả luồng C1–C11, 3 vai; contract API + mock** | **30/11/2026, 22:00** | **Đang làm** | `client/`, `docs/api/`, `mock/`, `FRONTEND.md`, `docs/pa3/` |
| PA#4 | Server Express thay mock, cùng contract | — | Chưa giao | |
| PA#5–6 | Theo đề sau | — | Chưa giao | |

Kế hoạch, timeline và task của PA#3: **`docs/pa3/PA3-meeting-prep.md`**.

## 2. Cấu trúc repo

```text
.
├── client/                 app React (Vite) — PA#3 trở đi
│   ├── src/
│   │   ├── lib/api.js      cách duy nhất để gọi API (/api, Bearer token, dạng lỗi chung)
│   │   ├── styles/         token màu, spacing, font Inter
│   │   ├── App.jsx         các route
│   │   └── main.jsx
│   ├── vite.config.js      chuyển /api sang http://localhost:3001 (dev và preview)
│   └── package.json, package-lock.json
├── mock/
│   ├── server.mjs          mock API, chỉ module có sẵn của Node
│   └── data/               dữ liệu khởi đầu (users, campaigns, applications, interviewers, rooms)
├── docs/
│   ├── api/                contract API: README.md + 01-auth.md, 02-…
│   ├── clubflow/           brief ClubFlow (bản mới nhất)
│   ├── pa1/                3 màn hình gốc của brief
│   └── pa3/                rubric PA#3, kế hoạch + task
├── tools/contract-check.mjs   tool thầy dùng chấm contract (kèm README)
├── brief/pa<N>/            prompt của từng người theo mốc
├── ai-log/pa<N>/           AI-LOG của từng người theo mốc
├── brief.md, AI-LOG.md     bản gộp để nộp
├── FRONTEND.md             cách chạy, tài khoản demo, routes, thư viện (nộp PA#3)
├── SELF_ASSESSMENT_REPORT.md
└── CLAUDE.md, AGENTS.md    rules
```

## 3. Cài đặt một lần

1. Cài **Node.js 22.12 trở lên** (`node --version`) và Git. Client cũng chạy với Node.js từ 20.19 trong dòng 20.x. Mock và contract checker chạy được từ Node.js 18.
2. Đặt tên và email sinh viên cho Git. Zip nộp mang theo email trong commit, không mang tài khoản GitHub:

   ```sh
   git config --global user.name "<Họ tên>"
   git config --global user.email "<MSSV>@student.hcmus.edu.vn"
   ```

   Thêm email này vào GitHub (Settings → Emails) để commit gắn với tài khoản.
3. Clone và cài thư viện cho app:

   ```sh
   git clone https://github.com/NguyenTienMinh2510/clubflow.git
   cd clubflow/client
   npm ci
   ```

   Mock **không** cần `npm install`.
4. Bật hook chung của nhóm (trong thư mục `clubflow`):

   ```sh
   git config core.hooksPath .githooks
   ```

   Hook chặn commit thẳng `main`, file `.env`, `node_modules/`, `client/dist/`, chuỗi giống key hoặc mật khẩu, và file Markdown do assistant tạo sai chỗ. Bị chặn thì đọc thông báo và sửa, không dùng `--no-verify`.

## 4. Chạy dự án

```sh
# terminal 1 — mock API ở http://localhost:3001
node mock/server.mjs
# chế độ khác: Git Bash   MOCK_MODE=slow node mock/server.mjs
#              PowerShell $env:MOCK_MODE='slow'; node mock/server.mjs
# MOCK_MODE: normal | slow (2 s) | error (500, trừ đăng nhập) | empty (mọi danh sách rỗng)

# terminal 2 — app ở http://localhost:5173
cd client
npm run dev

# chạy thử bản build (đúng thứ thầy chấm) ở http://localhost:4173
npm run build
npx vite preview
```

Kiểm tra contract (restart mock trước mỗi lần chạy):

```sh
node tools/contract-check.mjs --base http://localhost:3001
```

Tài khoản demo nằm trong `FRONTEND.md` → *Demo accounts* (`exec`, `studentA`, `int-content`, `int-comms`, `int-events`).

### Test end-to-end

Playwright mở bản build trên server thật và đi hết luồng: tạo campaign, setup, publish, nộp đơn, duyệt, xếp lịch, assessment, kết quả. Nó cũng mở từng màn ở 360, 768 và 1280 px. **Mỗi lần chạy xoá mọi bảng của database được chỉ định**, nên luôn dùng database tạm:

```sh
docker run -d --rm --name clubflow-e2e -e POSTGRES_USER=clubflow -e POSTGRES_PASSWORD=local -p 127.0.0.1:55439:5432 postgres:17
(cd client && npm ci && npm run build) && (cd server && npm ci --ignore-scripts)
cd e2e && npm ci && npx playwright install --only-shell chromium   # một lần
E2E_DATABASE_URL=postgres://clubflow:local@127.0.0.1:55439/clubflow npm test   # EXAMPLE
npm run report                                                     # ảnh từng bước
docker stop clubflow-e2e
```

## 5. Quy trình làm một task

Mỗi task là một GitHub issue, có người làm, hạn và điều kiện "xong khi". Thứ tự **bắt buộc** (thầy kiểm tra bằng `git log`):

1. **Contract:** viết endpoint vào `docs/api/<số>-<resource>.md` (ai được gọi, tham số, body có giới hạn, câu trả lời thành công, mọi lỗi, ít nhất một ví dụ `http`), thêm dòng vào bảng trong `docs/api/README.md`. Commit.
2. **Mock:** thêm route vào `mock/server.mjs` (và dữ liệu vào `mock/data/` nếu cần) trả lời đúng như contract. Chạy `contract-check` trên mock mới. Commit.
3. **Màn hình:** commit trước, rồi mới nhờ assistant nối màn hình vào contract (đưa file contract cho nó làm theo). Sau mỗi lần assistant sửa: `git diff -- docs/api mock`. Có thay đổi mình không yêu cầu thì từ chối.
4. **Kiểm tra:** mở route trực tiếp ở 360/768/1280, chạy mock đủ 4 chế độ, đọc log request của mock, form đúng quy tắc trong `CLAUDE.md`.
5. **Ghi lại:** prompt vào `brief/pa<N>/brief-<MSSV>.md`, entry vào `ai-log/pa<N>/AI-LOG-<MSSV>.md`, commit cùng công việc. Comment kết quả vào issue.
6. **Pull Request:** push nhánh, mở PR vào `main`, chờ người review approve rồi merge (mục 6).

Khi front end đã gọi một endpoint, mọi thay đổi sau đó của endpoint đó phải có một dòng trong `## Changes` cuối file contract (ngày, đổi gì, vì sao).

## 6. Git và commit

- **Không commit hay push thẳng lên `main`.** Mỗi issue làm trên một nhánh riêng rồi mở Pull Request:

  ```sh
  git switch main && git pull --rebase
  git switch -c review/42-application-list   # <scope>/<số issue>-<mô tả ngắn>
  # ... commit như bình thường ...
  git push -u origin review/42-application-list
  gh pr create --base main --fill            # hoặc mở PR trên GitHub
  ```

- PR có `Closes #<số>` và các kiểm tra đã chạy trong mô tả. Cần **1 người khác approve**: Sơn review Anh, Minh review Sơn, Anh review Minh. PR đổi `docs/api/` thì thêm người có màn hình gọi endpoint đó.
- **Cross-check** do người còn lại làm, nên phần của ai cũng được cả hai người kia xem: Anh cross-check Sơn (X1), Sơn cross-check Minh (X2), Minh cross-check Anh (X3). Review PR = đọc diff trước khi merge. Cross-check = chạy app thật trên `main` sau khi merge, đi các bước của người kia theo Phụ lục A của `docs/pa3/PA3-meeting-prep.md`, comment kết quả từng mục vào issue X. Lỗi tìm được sửa bằng PR mới.
- Được approve thì người mở PR bấm **Create a merge commit** (không squash, không rebase merge), rồi xoá nhánh.
- Cần lấy thay đổi mới của `main` vào nhánh: chưa push thì `git pull --rebase origin main`; đã push thì `git merge origin/main`. Xung đột thì không ép gì cả, hỏi Minh.
- Không `git add .`; thêm đúng file mình sửa. Không `--amend`/`rebase` commit đã push, không `push --force`.
- Message theo Conventional Commits, tiếng Anh: `<type>(<scope>): <đổi gì>`.
  - type: `feat`, `fix`, `style`, `docs`, `chore`, `refactor`, `test`.
  - scope: `api`, `mock`, `client`, `auth`, `campaign`, `apply`, `review`, `schedule`, `interview`, `results`, `brief`, `log`, `frontend`.
  - Ví dụ: `docs(api): add GET /api/applications with filters`, `feat(mock): answer GET /api/applications`, `feat(review): application list with filters (C7)`.
- Mỗi bước hoặc nhóm bước ít nhất một commit. Không bao giờ ghi message "update".

## 7. Brief và AI-LOG

- **Brief** = prompt **nguyên văn** mình đưa cho assistant, theo thứ tự, không phải bản tóm tắt viết lại. Ghi ngày, tool, ngữ cảnh đã đưa.
- **AI-LOG**: mỗi lần giao việc cho assistant là một entry, tiếng Anh, gồm: *Tool, Asked for, Kept, Changed, Rejected, Checks, Commit*. Thầy đọc **Changed** và **Rejected** đầu tiên: ghi cụ thể assistant sai chỗ nào, check nào bắt được (chế độ mock, log request, mở route trực tiếp, `git diff -- docs/api mock`, độ rộng màn hình), mình đã bảo nó sửa thế nào. Mẫu: `docs/pa3/PA3-meeting-prep.md` → Phụ lục B.
- Minh gộp file của 3 người thành `brief.md` và `AI-LOG.md` ở thư mục gốc trước khi nộp.

## 8. Ai sửa file nào

- Mỗi người sửa phần được giao trong issue của mình: file contract, route của mock, màn hình, và brief/log của mình.
- File chung do **Minh** sửa: `CLAUDE.md`, `AGENTS.md`, `README.md`, `FRONTEND.md`, `docs/api/README.md`, phần chung của `mock/server.mjs`, phần dùng chung trong `client/src/` (router, đăng nhập, `lib/api.js`, layout, styles), `client/package.json`, `client/vite.config.js`, `brief.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`. Cần đổi thì nhắn nhóm.
- Thêm thư viện mới: hỏi Minh trước, rồi ghi vào `FRONTEND.md` → *Libraries*.

## 9. Quyết định của nhóm

Quyết định của product owner (bài *ClubFlow — questions for the product owners* trên group FB, bắt đầu bằng `#WAD24KTPM1`) được dẫn link trong `FRONTEND.md` → *Product owner decisions*. Bảng dưới là quyết định của nhóm.

| Ngày | Ai chốt | Quyết định |
|---|---|---|
| 30/10/2026 | Họp nhóm | Commit thẳng lên `main`, `git pull --rebase` trước khi push; Conventional Commits |
| 05/11/2026 | Minh | Đổi đề sang ClubFlow, giữ repo cũ (lịch sử commit tính điểm), đổi tên thành `clubflow` |
| 07/11/2026 | Minh | PA#2 giữ HTML + CSS tĩnh dù thầy cho dùng React |
| 18/11/2026 | Minh | PA#3: React + Vite + React Router (`BrowserRouter`), CSS thường dùng lại token và font Inter từ PA#2, Motion cho animation; không CSS framework, không UI kit |
| 21/11/2026 | Minh | Bỏ commit thẳng lên `main`: mỗi issue một nhánh và một PR, cần 1 người khác approve, merge bằng merge commit; vẫn giữ cross-check X1–X3 do người thứ ba làm |
| 18/11/2026 | Minh | Dữ liệu mẫu PA#3: giữ SAB Recruitment 2026 (mở 15/09, đóng 30/10, phỏng vấn 07/11/2026); vị trí thứ ba đổi từ *Design & Media* thành **Communications Officer** để khớp ví dụ của rubric. Student A = Nguyễn Hoài An: A01 Content, A02 Communications. Interviewer: Ngô Thanh Tâm (Content, `int-content`), Lương Bảo Châu (Communications, `int-comms`), Phạm Minh Đức (Event Operations, `int-events`) |
| 18/11/2026 | Product owner | Một chiến dịch. Executive được **đóng nhận đơn sớm** (hoặc gia hạn) khi chiến dịch đang nhận đơn (trả lời Q-03), nên luồng đi được từ C5 (đang mở) đến C9 (đã đóng). Các quyết định khác của product owner (form nộp đơn, chọn ít nhất 3 khung giờ, đánh giá, công bố kết quả…) ghi trong `FRONTEND.md` → *Product owner decisions*; đặc tả nghiệp vụ v1.1 ở `docs/clubflow/ClubFlow_Business_Description-v1.1.docx` |

## 10. Deploy

Một web service chạy cả hai phần: Express trả `/api` và bản build của client. Dữ liệu và CV nằm trong PostgreSQL. Cấu hình ở `render.yaml`.

1. Tạo database PostgreSQL trên [Neon](https://neon.com) (gói free) và copy connection string.
2. Trên [Render](https://dashboard.render.com/blueprints): **New Blueprint**, chọn repo này, dán connection string vào `DATABASE_URL`. `JWT_SECRET` do Render tự sinh.
3. `GOOGLE_CLIENT_ID` (tuỳ chọn) bật đăng ký và đăng nhập Google cho mail trường `@student.hcmus.edu.vn` và `@clc.fitus.edu.vn`. Tạo **OAuth Client ID** loại **Web application** trong [Google Cloud Console](https://console.cloud.google.com/apis/credentials), thêm địa chỉ web (và `http://localhost`, `http://localhost:<cổng>` khi chạy trên máy) vào **Authorized JavaScript origins**. Không cần client secret. Để trống thì nút Google tự ẩn.
4. Lần chạy đầu server thấy database trống nên tự tạo bảng và dữ liệu demo. Các lần sau không đụng tới dữ liệu.

**Vercel** (thay cho Render): `vercel.json` đưa client lên CDN và chạy Express thành một Function (`api/index.mjs`). Trong thư mục gốc: `npx vercel link`, `npx vercel integration add neon` (tạo database và `DATABASE_URL`), thêm biến `JWT_SECRET`, rồi `npx vercel deploy --prod`. Vercel từ chối request trên 4,5 MB nên form nhận CV tối đa 4 MB.

Trả demo về ban đầu (**xoá mọi dữ liệu hiện có**): `DATABASE_URL=<connection string> JWT_SECRET=x npm run seed` trong `server/`.

Gói free của Render ngủ sau 15 phút không có truy cập; lần mở kế tiếp chờ khoảng một phút.

| Vai | E-mail | Mật khẩu |
|---|---|---|
| Executive | `exec@clubflow.test` | `exec-demo` |
| Applicant | `studenta@clubflow.test` | `studenta-demo` |
| Interviewer | `int-content@clubflow.test` | `int-content-demo` |

Đây là tài khoản demo công khai: ai cũng đăng nhập và sửa được dữ liệu, nên không nhập thông tin thật.
