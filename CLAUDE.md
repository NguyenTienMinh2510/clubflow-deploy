# Quy tắc dự án — ClubFlow

Quy tắc cho mọi assistant và mọi thành viên làm ClubFlow (đồ án cuối kỳ của lớp) trong repo này. Đề gốc: `docs/clubflow/ClubFlow-final-project-brief.pdf`. Mỗi mốc (PA#<N>) có rubric, kế hoạch và danh sách task trong `docs/pa<N>/`; rubric của mốc hiện tại chính là đề bài. Task và hạn là GitHub issues trên project board của https://github.com/NguyenTienMinh2510/clubflow. Hướng dẫn chung cho người: `README.md`.

Mốc hiện tại: **PA#4 — Back end in Express** và **PA#5 — Harness and AI dossier**, cùng hạn 07/12/2026, 22:00 (`docs/pa4/PA4-rubric-express-back-end.pdf`; rubric PA#5 trên Classroom; kế hoạch và task trong `docs/pa4/PA4-PA5-meeting-prep.md`). Nhóm nộp trước 18:00.

## Ngôn ngữ

- Tài liệu nhóm đọc (`README.md`, `CLAUDE.md`, `AGENTS.md`, `docs/pa<N>/` kế hoạch, comment trong issue) viết **tiếng Việt**. Thuật ngữ kỹ thuật, tên lệnh, tên file giữ nguyên.
- File nộp mà rubric bắt buộc tiếng Anh thì viết **tiếng Anh**: `FRONTEND.md`, `docs/api/`, `brief.md` (riêng prompt giữ nguyên văn), `AI-LOG.md` và `ai-log/`, `SELF_ASSESSMENT_REPORT.md`. Commit message tiếng Anh.
- Chữ trên giao diện tiếng Anh như brief (tên nút mà script chấm sẽ bấm: Publish Campaign, Shortlist Candidate, Approve & Confirm Schedule…). Tên người tiếng Việt.
- Không sửa file gốc của thầy hoặc product owner (`docs/pa<N>/` rubric, `docs/clubflow/`, `tools/`).

## Thành viên và phạm vi sửa

| Thành viên | MSSV | File log của mình |
|---|---|---|
| Phạm Nhựt Anh | 24127014 | `brief/pa<N>/brief-24127014.md`, `ai-log/pa<N>/AI-LOG-24127014.md` |
| Nguyễn Trường Sơn | 24127233 | `brief/pa<N>/brief-24127233.md`, `ai-log/pa<N>/AI-LOG-24127233.md` |
| Nguyễn Tiến Minh | 24127079 | `brief/pa<N>/brief-24127079.md`, `ai-log/pa<N>/AI-LOG-24127079.md`, điều phối |

- Mỗi người sở hữu các bước (C1–C11), file contract trong `docs/api/`, route của mock và màn hình được giao trong issue của mình. Chỉ sửa phần của mình.
- File chung do Minh sửa: `CLAUDE.md`, `AGENTS.md`, `README.md`, `FRONTEND.md`, `docs/api/README.md`, phần chung của `mock/server.mjs` (chế độ, đăng nhập, routing), phần dùng chung trong `client/src/` (router, auth context, API helper, layout, styles), `client/package.json`, `client/vite.config.js`, `brief.md`, `AI-LOG.md`, `SELF_ASSESSMENT_REPORT.md`. Cần đổi thì nhắn nhóm.
- Khi được nhờ sửa file ngoài phạm vi của người yêu cầu, assistant phải dừng lại và nói rõ.

## Stack

- `client/`: app React làm bằng Vite. React Router (`BrowserRouter`). CSS thường (`client/src/styles/`) với token màu, thang spacing (`--space-1`…`--space-8`) và font Inter tự host trong `client/src/styles/tokens.css`; đóng gói vào bản build. Motion cho animation (xem *Thiết kế và animation*). Không JS framework khác (không Next.js, không Remix framework mode), không CSS framework, không UI kit.
- `mock/server.mjs`: chỉ module có sẵn của Node (`node:http`, `node:fs`, `node:path`, `node:url`), không `npm install`. Chạy ở cổng `PORT` (mặc định 3001), chế độ theo `MOCK_MODE` (`normal`, `slow`, `error`, `empty`), dữ liệu từ `mock/data/`, mọi thay đổi giữ trong bộ nhớ, mỗi request in một dòng log (method, path, status).
- `docs/api/`: contract. `README.md` (base path `/api`, `Authorization: Bearer <token>`, một dạng lỗi chung, các status code, bảng endpoint) và mỗi resource một file có số thứ tự (`01-auth.md`, `02-…`). Ví dụ là các khối `http` mà `tools/contract-check.mjs` gửi theo thứ tự file vào một mock vừa khởi động.
- Client cần Node.js từ 22.12 hoặc từ 20.19 trong dòng 20.x. Mock và contract checker chạy được từ Node.js 18. Lệnh: `node mock/server.mjs`; trong `client/`: `npm ci`, `npm run dev`, `npm run build`, `npx vite preview`; contract: `node tools/contract-check.mjs --base http://localhost:3001` (restart mock trước).
- Gate (giống `HARNESS.md` → *How to run them* và CI), chạy trước khi báo xong: `cd client && npm ci && npm run format:check && npm run lint && npm run build`; `cd server && npm ci --ignore-scripts && npm run format:check && npm run lint && npm test`; hook: `node --test scripts/pre-commit.test.mjs`.
- `server/` (PA#4): Express 5, PostgreSQL 17 qua `pg`, `jsonwebtoken` (HS256, 8 giờ), `bcryptjs`, `multer`; test `node:test` gửi HTTP thật, chạy tuần tự. `src/config.js` là chỗ **duy nhất** đọc env; `src/app.js` (`createApp()`), `src/db.js` (`query`, `withTransaction`), `src/errors.js` (error shape), `src/middleware/auth.js`; schema chỉ ở `db/schema.sql`; `src/seed.js` lấy `mock/data/` cộng `studentB` (A13) và note của A01. Lệnh trong `server/`: `npm ci --ignore-scripts`, `npm run seed`, `npm start`, `npm test`, `npm run lint`. Test dùng `test/helpers.js` (`startTestServer`, `login`, `send`).
- Server không bao giờ: commit `.env` hay secret mặc định trong code; `cors()` không có danh sách origin; ghép chuỗi vào SQL (luôn `$1`); đổi schema ngoài `db/schema.sql`; sửa, skip hay nới test để pass; đọc giờ máy cho luật nghiệp vụ (dùng `config.appToday`); dùng gói cần script cài đặt; đưa CV hay dữ liệu sinh viên thật vào prompt hoặc seed.
- Dữ liệu mẫu: chỉ trong `mock/data/`. Theo ví dụ của brief (mục 3.4): Student A nộp Content và Communications, tạo thành A01 và A02. Một chiến dịch và một mốc thời gian trên mọi màn hình. Nghiệp vụ chi tiết theo đặc tả của product owner (`docs/clubflow/ClubFlow_Business_Description-v1.1.docx`) và các câu trả lời trong `FRONTEND.md` → *Product owner decisions*.

## Contract đi trước

1. Viết hoặc sửa endpoint trong `docs/api/` rồi commit.
2. Cho mock trả lời đúng như contract rồi commit.
3. Sau đó mới nhờ assistant nối màn hình vào, đưa file contract cho nó làm theo.

- Chỉ gọi endpoint có trong contract. Màn hình cần endpoint hoặc trường chưa có thì **dừng lại và báo**; không tự thêm.
- Không sửa `docs/api/` hay `mock/` nếu yêu cầu không nói đúng thay đổi đó. Sau mỗi lần assistant sửa, chạy `git diff -- docs/api mock`; thay đổi không được yêu cầu thì từ chối và ghi vào log.
- Khi front end đã gọi một endpoint, mọi thay đổi sau đó của endpoint đó có một dòng trong `## Changes` của file: ngày, đổi gì, vì sao.
- Front end chỉ gọi đường dẫn tương đối (`/api/applications`) qua một API helper duy nhất trong `client/src/lib/api.js`, helper này gắn `Authorization: Bearer <token>` và đọc dạng lỗi. `client/vite.config.js` chuyển `/api` sang `http://localhost:3001` ở cả `server.proxy` và `preview.proxy`.

## Luôn luôn

- Mọi dữ liệu trên màn hình của luồng chính lấy từ API. Số đếm (thống kê, Proposed/Conflict/Unassigned) tính từ câu trả lời của API, không gõ tay.
- Mỗi màn có tải dữ liệu đều có trạng thái loading, lỗi kèm nút Retry (Retry tải lại dữ liệu, không reload trang) và trạng thái rỗng (ở chế độ `empty` số đếm về 0).
- Mỗi thứ màn hình tải chỉ gửi một request; ô tìm kiếm có debounce hoặc huỷ request cũ (`AbortController`). Sau một hành động (Shortlist, Save Changes…) màn cập nhật từ câu trả lời của API, không reload trang.
- Mọi route trong `FRONTEND.md` → *Routes* mở trực tiếp được, kể cả sau khi reload, và tự tải dữ liệu của nó. Đường dẫn lạ hiện màn not found. Chưa đăng nhập thì route bảo vệ chuyển tới sign-in rồi quay lại route đó; vai này mở route của vai khác thì bị chặn.
- Người dùng đã đăng nhập và token nằm trong một context, đọc qua hook (`useAuth`); vai lấy từ câu trả lời đăng nhập, không lấy từ URL. Đăng xuất xoá cả hai.
- Form: mỗi input có `<label>` nhìn thấy được; kiểm tra giới hạn của contract trước khi gửi; sau lần bấm đầu, mỗi ô có lỗi hiện thông báo ngay cạnh, gắn bằng `aria-describedby` và `aria-invalid`; lỗi `400` từ API hiện đúng vào ô tương ứng; dữ liệu đã nhập giữ nguyên sau lỗi; nút submit khoá khi đang gửi. Form nộp đơn chặn trước khi gửi: CV không phải PDF, CV trên 5 MB, statement trên 300 từ.
- Responsive và semantic: dùng được ở 360, 768 và 1280 px, không tràn ngang; nút và link đứng riêng cao ít nhất 44 px; bảng rộng cuộn trong khung riêng; landmark (`header`, `nav`, `main`, `footer`), mỗi màn một `<h1>`, không nhảy cấp heading; hành động là `<button>`, chuyển trang là `<Link>` của router (`<a href>`) hoặc nút submit của form.
- Trạng thái không bao giờ chỉ thể hiện bằng màu: badge nào cũng có chữ.
- A01 và A02 là hai đơn riêng: quyết định trên đơn này không bao giờ đổi đơn kia.
- Commit trước mỗi lần nhờ assistant, để mỗi thay đổi của nó là một diff riêng.
- Sau mỗi phiên làm với assistant: dán prompt nguyên văn vào `brief/pa<N>/brief-<MSSV>.md`, thêm entry vào `ai-log/pa<N>/AI-LOG-<MSSV>.md` (Tool, Asked for, Kept, Changed, Rejected, Checks, Commit), rồi commit cùng công việc.
- Trước khi nói một bước đã xong: mở route của bước đó trực tiếp ở 360/768/1280, chạy mock đủ 4 chế độ, đọc log request của mock, chạy `contract-check` trên mock mới.

## Fix these (theo brief, phải đúng trên mọi màn hình)

- Một mốc thời gian trên mọi màn hình (mở đơn, đóng đơn, ngày phỏng vấn theo đúng thứ tự).
- Mỗi màn có tiêu đề riêng (màn duyệt đơn không bao giờ ghi "Create Recruitment Campaign · DRAFT MODE").
- Drawer chi tiết đơn và danh sách đều đọc được ở mọi độ rộng; drawer không bao giờ che danh sách.
- Số đếm khớp nhau và tính từ dữ liệu của API.
- Conflict là trùng giờ thật và nêu rõ trùng với buổi nào.
- Không ai vừa là ứng viên vừa là người phỏng vấn.
- Không có chữ "verified" ở đâu cả (xác minh tài khoản trường thuộc *Not Building*).
- Không có footer mẫu ("©", Privacy Policy, Terms of Service, Support Center).

## Không bao giờ

- Không viết dữ liệu vào component ở các màn của luồng chính; không có mảng dữ liệu mẫu trong `client/src/`.
- Không dùng URL API tuyệt đối (`http://localhost:3001/...`), không endpoint hay trường nào ngoài contract.
- Không sửa `docs/api/` hay `mock/` khi yêu cầu không có; không đổi contract mà front end đã gọi khi chưa có dòng `## Changes`.
- Không `npm install` cho mock; `mock/` không import gói npm nào.
- Không thêm dependency khi chưa hỏi Minh; dependency nào cũng ghi vào `FRONTEND.md` → *Libraries* kèm lý do. Không CDN, không Tailwind, không icon font.
- Không đặt chiều rộng cố định bằng px cho khối layout, không `overflow-x: hidden` trên `html`/`body`/khung trang, không `!important`, không chữ dưới 16 px.
- Không dùng `<div>` hay `<span>` làm nút hoặc link; không dùng `onClick` để chuyển trang ở chỗ cần `<Link>`; không `href="#"`.
- Không lorem ipsum. Không làm gì thuộc *Not Building*: nhiều CLB, đăng ký hoặc khôi phục tài khoản, xác minh tài khoản trường, SSO, xếp hạng bằng AI, dashboard phân tích, chat.
- Không đưa `node_modules/` hay `.env` vào Git. `client/dist/` là bản build, không commit; nó được đưa vào zip nộp.
- Không sửa file của thành viên khác, brief hay log của người khác; không viết lại lịch sử đã push (`--amend`/`rebase` commit đã push, `push --force`); không `git add .` — thêm đúng file.
- Không bịa kết quả kiểm tra, ngày, commit, quyết định của nhóm hay câu trả lời của product owner trong log hay báo cáo.

## Product owner

Câu hỏi đặt dưới bài "ClubFlow — questions for the product owners" trên group Facebook của lớp, bắt đầu bằng `#WAD24KTPM1`. Đọc các câu đã hỏi và đặc tả nghiệp vụ của product owner trước khi hỏi. Mọi quyết định mà màn hình dựa vào được dẫn link trong `FRONTEND.md` → *Product owner decisions*. Product owner không bỏ được bước nào trong C1–C11.

## Git

- Đặt danh tính một lần: `git config --global user.name "<họ tên>"`, `git config --global user.email "<MSSV>@student.hcmus.edu.vn"`. Zip nộp mang theo thông tin này, không mang tài khoản GitHub.
- Bật hook chung một lần mỗi clone: `git config core.hooksPath .githooks`. `.githooks/pre-commit` chặn commit thẳng `main`, file `.env`, `node_modules/`, `client/dist/`, chuỗi giống key/token/mật khẩu DB, test còn chỗ giữ chỗ (`assert.fail` chờ viết, `HUMAN_ASSERTION…`), `.skip`, `.only`, `todo` (commit đầu tiên của file test phải có assertion thật: thầy chạy lại đúng bản đó, #106), và file Markdown mới do assistant tạo ngoài `brief/`, `ai-log/`, `docs/`, `tasks/`, `results/`, `checks/` và file nộp ở gốc. Hook chặn thì sửa theo thông báo của nó; không bao giờ `--no-verify`.
- **Không commit hay push thẳng lên `main`** (kể cả Minh). Mỗi issue một nhánh tạo từ `main` mới nhất, tên `<scope>/<số issue>-<mô tả ngắn>` (ví dụ `review/42-application-list`), mở Pull Request vào `main`.
- PR: tiêu đề theo Conventional Commits, mô tả có `Closes #<số>` và các kiểm tra đã chạy. Cần **1 người khác approve** mới merge. Người review PR: Sơn review Anh, Minh review Sơn, Anh review Minh; PR đổi `docs/api/` thì thêm người có màn hình gọi endpoint đó.
- Ngoài review PR còn **cross-check**, do người còn lại làm, để phần của ai cũng được cả hai người kia xem: Anh cross-check Sơn (X1), Sơn cross-check Minh (X2), Minh cross-check Anh (X3). Review PR là đọc diff trước khi merge; cross-check là chạy app thật trên `main` sau khi merge, đi các bước của người kia theo `docs/pa3/PA3-meeting-prep.md` → Phụ lục A, comment kết quả từng mục vào issue X. Lỗi tìm được sửa bằng PR mới.
- Merge bằng **Create a merge commit** (giữ từng commit và tác giả), người mở PR tự merge sau khi được approve, rồi xoá nhánh. Không squash, không rebase merge.
- Nhánh cần lấy thay đổi mới của `main`: trước lần push đầu dùng `git pull --rebase origin main`; nhánh đã push thì dùng `git merge origin/main`. Xung đột thì không ép gì cả, hỏi Minh.
- Thứ tự: contract của endpoint, rồi mock của nó, mỗi cái commit trước code front end gọi nó. Sau đó mỗi bước hoặc nhóm bước ít nhất một commit.
- Conventional Commits bằng tiếng Anh: `<type>(<scope>): <đổi gì>`.
  - type: `feat`, `fix`, `style`, `docs`, `chore`, `refactor`, `test`.
  - scope: `api` (contract), `mock`, `client`, `auth`, `campaign`, `apply`, `review`, `schedule`, `interview`, `results`, `brief`, `log`, `frontend`.
  - ví dụ: `docs(api): add GET /api/applications with filters`, `feat(mock): answer GET /api/applications`, `feat(review): application list with filters (C7)`.
- Không bao giờ ghi message kiểu "update".

### Việc tiếp theo (assistant tự báo)

Hook tự chạy `scripts/next-steps.mjs` đầu mỗi phiên và sau mỗi `git push` / `gh pr …`: Claude Code qua `.claude/settings.json`, Codex qua `.codex/hooks.json` (lần đầu Codex hỏi tin hook, chọn tin). Assistant nhắc lại danh sách **Việc tiếp theo** hook in ra (mỗi dòng: số PR, việc cần làm, lệnh). Chạy tay: `node scripts/next-steps.mjs`. Cần `gh` đã đăng nhập; không có thì hook im lặng, khi đó assistant tự chạy các lệnh dưới đây. Đổi cặp review thì sửa cả bảng này và `REVIEWS` trong script.

| Login GitHub | Người | Review PR của |
|---|---|---|
| `AnhPham2710apg` | Anh | `NguyenTienMinh2510` (Minh) |
| `TruongSn` | Sơn | `AnhPham2710apg` (Anh) |
| `NguyenTienMinh2510` | Minh | `TruongSn` (Sơn) |

```sh
gh api user --jq .login                                   # biết mình là ai
gh pr list --author <người mình review> --json number,title,reviewDecision,isDraft   # PR mình phải review
gh pr list --search "review-requested:@me"                # PR khác nhờ mình review (vd. đổi docs/api/)
gh pr list --author @me --json number,title,reviewDecision,mergeable,statusCheckRollup  # PR của mình
```

- PR cần mình review, chưa có review của mình: **review** (`gh pr diff <số>`, rồi `gh pr review <số> --approve` hoặc `--request-changes -b "<lý do>"`).
- PR của mình `CHANGES_REQUESTED` hoặc có comment chưa trả lời (`gh pr view <số> --comments`): **sửa theo review**, push, trả lời từng comment.
- PR của mình `APPROVED`, `MERGEABLE`, CI xanh: **merge** (`gh pr merge <số> --merge --delete-branch`).
- PR của mình CI đỏ: **sửa gate trước**, không merge.
- PR của mình chưa có reviewer: gán đúng người theo bảng (`gh pr edit <số> --add-reviewer <login>`). Mở PR mới luôn có `--reviewer <login>`.

## Thiết kế và animation trong `client/`

- Skill thiết kế, nếu máy có:
  - `ui-ux-pro-max` cho bố cục, màu, chữ, accessibility và kiểm tra responsive của mọi màn.
  - `frontend-design` cho hướng thị giác của một màn (khoảng cách, thứ bậc, chi tiết), áp vào nội dung ClubFlow thật.
  - `design-taste-frontend` chỉ cho trang chiến dịch công khai (C1) mà khách xem trước khi đăng nhập; không dùng cho các màn sau đăng nhập.
  - `dataviz` trước khi làm biểu đồ, ô thống kê hay số đếm (thống kê ở C7, số đếm lịch ở C8).
  - `webapp-testing` hoặc Playwright MCP để kiểm tra trên trình duyệt ở 360, 768 và 1280 px.
- Skill nào không có thì nói rõ và làm theo quy tắc này. Lời khuyên của skill không bao giờ đè lên rubric, brief hay quy tắc này.
- Phong cách: tối giản hiện đại. Card trắng viền nhạt có bóng nhẹ trên nền xám nhạt; nút chính và Sign out màu cam (`--color-cta`), màu xanh cho viền nút phụ, link, mục menu và bước hiện tại; màu trạng thái chỉ dùng ở chỗ có ý nghĩa. Màu chỉ lấy từ token trong `client/src/styles/`; mọi cặp chữ/nền đạt 4.5:1.
- Thư viện animation: Motion (gói `motion`, `import { motion } from "motion/react"`), cài bằng npm và đóng gói vào `client/dist/`. Không CDN. Ghi trong `FRONTEND.md` → *Libraries* kèm lý do. Không dùng thư viện animation thứ hai.
- Chỉ dùng animation ở chỗ giúp hiểu thay đổi: drawer CV mở cạnh danh sách (C7), chuyển màn, skeleton khi loading, dòng đổi trạng thái (Shortlisted, Rejected, Proposed, Conflict, Unassigned), thông báo kết quả (C11), và hiệu ứng mở đầu tuỳ chọn ở trang chiến dịch công khai (C1).
- Ngắn: 150–300 ms, ease-out, chỉ opacity và transform. Không animation lặp hay trang trí trên các màn của luồng chính, trừ vệt sáng 2 giây trên nút chính và Sign out (#218, Minh quyết định cho bản demo).
- Tôn trọng `prefers-reduced-motion`: bọc app trong `<MotionConfig reducedMotion="user">` để tắt animation với người dùng đã chọn giảm chuyển động.
- Animation không bao giờ được: giấu dữ liệu trong lúc chờ (nội dung có trong DOM và đọc được ngay khi API trả lời), gây tràn ngang ở 360 px, để drawer che danh sách, làm vùng bấm nhỏ hơn 44 px, hay làm chậm nút đến mức mất click.

## File nội bộ

`task_plan.md`, `findings.md`, `progress.md` là file kế hoạch nội bộ, Git bỏ qua.
