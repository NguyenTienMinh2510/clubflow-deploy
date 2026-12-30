# Quy tắc dự án — ClubFlow

Quy tắc cho mọi assistant và mọi người sửa repo này. Cách chạy: `README.md`. Route, component, luật nghiệp vụ: `FRONTEND.md`. Cấu hình, dữ liệu, luật ở server: `BACKEND.md`.

## Ngôn ngữ

- `README.md`, `CLAUDE.md`, `AGENTS.md` viết tiếng Việt. `FRONTEND.md`, `BACKEND.md`, `docs/api/` và commit message viết tiếng Anh.
- Giao diện có tiếng Việt và tiếng Anh: viết câu tiếng Anh trong `t(...)`, thêm bản dịch vào `client/src/locales/vi/`. Không gọi `t()` ở cấp module. Câu mới từ API thêm vào `server.js`.

## Stack

- `client/`: React + Vite, React Router (`BrowserRouter`), CSS thường với token trong `client/src/styles/tokens.css`, Motion cho animation. Không framework, CSS framework, UI kit hay icon font khác.
- `server/`: Express 5, PostgreSQL 17 qua `pg`, `jsonwebtoken`, `bcryptjs`, `multer`. `src/config.js` là chỗ duy nhất đọc env, `src/db.js` có `query` và `withTransaction`, `src/errors.js` giữ dạng lỗi chung, schema chỉ ở `db/schema.sql`.
- `mock/`: chỉ module có sẵn của Node, không gói npm. Dữ liệu mẫu nằm trong `mock/data/`, server seed từ đó.
- `docs/api/`: contract. `e2e/`: Playwright. `api/index.mjs` và `vercel.json`: Vercel.

## Kiểm tra trước khi báo xong

- `client/`: `npm run format:check && npm run lint && npm run build`
- `server/`: `npm run format:check && npm run lint && npm test` (test xoá và nạp lại database trong `DATABASE_URL`)
- Đổi giao diện: chạy `e2e/` trên database tạm (README → *Test end-to-end*), xem ảnh ở 360 và 1280 px.
- Đổi contract hoặc mock: `node tools/contract-check.mjs --base http://localhost:3001` trên mock vừa khởi động.
- Đổi hook: `node --test scripts/pre-commit.test.mjs`

## API

- Đổi endpoint thì sửa theo thứ tự: `docs/api/`, `mock/`, `server/`, `client/`.
- Client chỉ gọi đường dẫn tương đối `/api/…` qua `client/src/lib/api.js`.
- SQL luôn dùng tham số `$1`. Không `cors()` mở, không secret mặc định trong code.
- Luật nghiệp vụ lấy giờ từ `config.appToday`, không đọc giờ máy.

## Giao diện

- Dữ liệu và số đếm trên màn hình lấy từ API, không viết sẵn trong component.
- Màn có tải dữ liệu phải có trạng thái loading, lỗi kèm nút Retry, và rỗng.
- Mọi route mở trực tiếp được và tự tải dữ liệu. Vai lấy từ `useAuth()`, không từ URL.
- Form: input có `<label>` nhìn thấy, lỗi hiện cạnh ô và gắn bằng `aria-describedby`, `aria-invalid`; giữ dữ liệu đã nhập sau lỗi; khoá nút khi đang gửi.
- Dùng được ở 360, 768 và 1280 px, không tràn ngang. Vùng bấm cao ít nhất 44 px, chữ từ 16 px, tương phản từ 4.5:1.
- Hành động là `<button>`, chuyển trang là `<Link>`. Trạng thái luôn có chữ, không chỉ màu.
- Màu và khoảng cách lấy từ token. Màu cam (`--color-cta`) cho nút chính, xanh lá cho xác nhận, đỏ cho từ chối.
- Animation ngắn (150–300 ms), chỉ opacity và transform, tôn trọng `prefers-reduced-motion`.

## Git

- Không commit thẳng `main`: tạo nhánh, mở PR, CI xanh rồi mới merge bằng merge commit.
- Conventional Commits tiếng Anh: `<type>(<scope>): <đổi gì>`. Thêm đúng file, không `git add .`.
- Bật hook một lần mỗi clone: `git config core.hooksPath .githooks`. Hook chặn thì sửa theo thông báo, không `--no-verify`.
- Không commit `.env`, `node_modules/`, `client/dist/`. Không viết lại lịch sử đã push.
- Thêm dependency thì hỏi trước.

`task_plan.md`, `findings.md`, `progress.md` là file nội bộ, Git bỏ qua.
