# ClubFlow

ClubFlow giúp một câu lạc bộ chạy trọn một đợt tuyển thành viên: Executive tạo chiến dịch và vị trí, sinh viên nộp đơn kèm CV, Executive duyệt đơn và xếp lịch phỏng vấn, Interviewer đánh giá, rồi kết quả được công bố cho từng đơn.

**Stack:** React 19 + Vite, Express 5, PostgreSQL 17, JWT, Playwright.

**Tác giả:** Nguyễn Tiến Minh, Phạm Nhựt Anh, Nguyễn Trường Sơn. Bản đầu tiên là đồ án của nhóm tại Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM; tài liệu môn học và lịch sử issue, PR nằm ở [repo gốc](https://github.com/NguyenTienMinh2510/clubflow).

## Tính năng

- **Executive:** tạo chiến dịch theo ba bước, duyệt đơn có tìm kiếm, lọc và xuất CSV, tự xếp lịch và báo trùng giờ, xác nhận lịch, công bố kết quả.
- **Applicant:** đăng ký tài khoản, nộp đơn kèm CV PDF, chọn giờ rảnh, theo dõi trạng thái và nhận kết quả.
- **Interviewer:** xem buổi phỏng vấn được giao, mở CV, gửi đánh giá.

## Cấu trúc

```text
client/      app React (Vite)
server/      API Express, schema PostgreSQL, dữ liệu mẫu
api/         điểm vào của server trên Vercel
mock/        mock API không cần database; server cũng lấy dữ liệu mẫu từ mock/data/
docs/api/    contract của API
e2e/         test Playwright
tools/       contract-check: so contract với API đang chạy
```

Chi tiết: [FRONTEND.md](FRONTEND.md) (route, component, luật nghiệp vụ) và [BACKEND.md](BACKEND.md) (cấu hình, mô hình dữ liệu, luật ở server).

## Chạy trên máy

Cần Node.js 22.12 trở lên và PostgreSQL 17 (hoặc Docker).

```sh
git clone https://github.com/NguyenTienMinh2510/clubflow-deploy.git
cd clubflow-deploy
git config core.hooksPath .githooks       # chặn commit .env, key và commit thẳng main

# terminal 1: API ở http://localhost:3001
cd server
npm ci --ignore-scripts
cp .env.example .env                      # điền DATABASE_URL và JWT_SECRET
npm run seed                              # xoá và tạo lại mọi bảng, nạp dữ liệu mẫu
npm start

# terminal 2: app ở http://localhost:5173
cd client
npm ci
npm run dev
```

Chỉ làm giao diện thì thay terminal 1 bằng `node mock/server.mjs`, không cần database. `MOCK_MODE` nhận `normal`, `slow`, `error` hoặc `empty`. Mock chưa có đăng ký tài khoản bằng Google.

## Kiểm tra

```sh
cd client && npm run format:check && npm run lint && npm run build
cd server && npm run format:check && npm run lint && npm test   # test tự nạp lại database trong DATABASE_URL
node --test scripts/pre-commit.test.mjs
node tools/contract-check.mjs --base http://localhost:3001       # trên mock vừa khởi động
```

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

## Deploy

Một web service chạy cả hai phần: Express trả `/api` và bản build của client. Dữ liệu và CV nằm trong PostgreSQL. Cấu hình ở `render.yaml`.

1. Tạo database PostgreSQL trên [Neon](https://neon.com) (gói free) và copy connection string.
2. Trên [Render](https://dashboard.render.com/blueprints): **New Blueprint**, chọn repo này, dán connection string vào `DATABASE_URL`. `JWT_SECRET` do Render tự sinh.
3. `GOOGLE_CLIENT_ID` (tuỳ chọn) bật đăng ký và đăng nhập Google cho mail trường `@student.hcmus.edu.vn` và `@clc.fitus.edu.vn`. Tạo **OAuth Client ID** loại **Web application** trong [Google Cloud Console](https://console.cloud.google.com/apis/credentials), thêm địa chỉ web (và `http://localhost`, `http://localhost:<cổng>` khi chạy trên máy) vào **Authorized JavaScript origins**. Không cần client secret. Để trống thì nút Google tự ẩn.
4. Lần chạy đầu server thấy database trống nên tự tạo bảng và dữ liệu demo. Các lần sau không đụng tới dữ liệu.

**Vercel** (thay cho Render): `vercel.json` đưa client lên CDN và chạy Express thành một Function (`api/index.mjs`). Trong thư mục gốc: `npx vercel link`, `npx neon deploy` (tạo bucket trong `neon.ts` và ghi biến vào `.env.local`), thêm lên Vercel `DATABASE_URL`, `AWS_ENDPOINT_URL_S3`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` và `JWT_SECRET`, rồi `npx vercel deploy --prod`. Vercel từ chối request trên 4,5 MB nên form nhận CV tối đa 4 MB.

Trả demo về ban đầu (**xoá mọi dữ liệu hiện có**): `DATABASE_URL=<connection string> JWT_SECRET=x npm run seed` trong `server/`.

Gói free của Render ngủ sau 15 phút không có truy cập; lần mở kế tiếp chờ khoảng một phút.

| Vai | E-mail | Mật khẩu |
|---|---|---|
| Executive | `exec@clubflow.test` | `exec-demo` |
| Applicant | `studenta@clubflow.test` | `studenta-demo` |
| Interviewer | `int-content@clubflow.test` | `int-content-demo` |

Đây là tài khoản demo công khai: ai cũng đăng nhập và sửa được dữ liệu, nên không nhập thông tin thật.
