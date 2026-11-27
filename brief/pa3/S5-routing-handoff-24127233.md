# S5/C7 — bàn giao tích hợp cho Minh

> 27 November update: the routes are registered on this branch. The old candidate/integration-blocker account below is historical. See [current production follow-up](S5-completion-24127233.md) for the review fix, actual production checks and remaining main-conflict/approval gates.


Ngày: 26/11/2026 (UTC+7). Sơn sở hữu màn C7; Minh sở hữu router, navigation và `FRONTEND.md`.

**Production integration: BLOCKED.** Nhánh S5 tạo từ `origin/main` tại `b7ae780`, độc lập với S4 #79. Sơn không sửa file chung. Candidate chỉ thêm route/header trong bản sao ở `.playwright-mcp/s5-candidate`; kết quả candidate không thay thế kiểm tra production sau tích hợp.

## 1. Import trong `client/src/App.jsx`

```jsx
import ApplicationScreening from './pages/ApplicationScreening.jsx'
```

Component tự import CSS cùng thư mục. Không cần sửa dependency, auth, API helper, shared styles hay `main.jsx`. App hiện đã có `MotionConfig reducedMotion="user"`.

## 2. Route trong `<Routes>`, trước `*`

```jsx
<Route path="/executive/applications" element={<RequireRole roles={['executive']}><ApplicationScreening /></RequireRole>} />
```

Giữ guard ngoài ở router theo quy ước dự án. Component cũng bọc guard để không tải dữ liệu khi bị gắn nhầm vào route công khai. Vai lấy từ `useAuth`, không từ URL.

Query tùy chọn: `campaignId`, `q`, `positionId`, `status`, `sortBy`, `sortOrder`, `page`, `pageSize`, `applicationId`. Các ID là opaque. Không có query thì tự lấy chiến dịch đầu tiên từ `GET /api/campaigns`, theo mô hình một chiến dịch hiện hành. ID chiến dịch không tìm được có thông báo và link phục hồi. `applicationId` mở drawer trực tiếp; ID không tồn tại hiện lỗi API và Retry. Đóng drawer chỉ bỏ `applicationId`, giữ các query khác. Back/Forward và reload khôi phục cùng ngữ cảnh.

## 3. Executive navigation

Trong header, cạnh các link dành cho Executive:

```jsx
{user.role === 'executive' && <NavLink to="/executive/applications">Applications</NavLink>}
```

Trong `RoleHome`, cạnh link scheduling:

```jsx
{role === 'executive' && <p><Link className="btn" to="/executive/applications">Application screening</Link></p>}
```

Giữ mọi link/route khác của Minh và Anh. C7 đã có `<Link to="/executive/schedule">Continue to Interview Scheduling</Link>` đúng route C8 hiện hành. C8 tự tải cùng chiến dịch từ collection; không cần thêm route tham số hay sửa code C8. Có thể lập lịch nháp khi vẫn còn Pending Review; chỉ xác nhận lịch mới cần duyệt hết và đóng đơn (contract 05). Không dùng thống kê đã lọc để khóa đường dẫn C8.

## 4. Dòng cần thêm vào `FRONTEND.md` → Routes

| Path | Role | Steps | Endpoints |
|---|---|---|---|
| `/executive/applications?campaignId=...&applicationId=...` (queries optional) | executive | C7, after campaign publication; C8 navigation uses the existing `/executive/schedule` | `GET /api/campaigns`, `GET /api/campaigns/:campaignId/schedule`, `GET /api/applications`, `GET /api/applications/statistics`, on-demand `GET /api/applications/:id`, `GET /api/applications/:id/cv`, `GET /api/applications/export.csv`, `PATCH /api/applications/:id/note`, `PATCH /api/applications/:id/screening` |

Thống kê và CSV cùng phạm vi campaign/search/position/status; CSV thêm sort, bỏ page/pageSize. Số người dùng `totalApplicants` từ API, không đếm số dòng của trang. Sau screening, C7 áp reply vào đơn rồi đọc lại list/stats để cập nhật tập đã lọc và số người phân biệt; không reload trang. Save note chỉ dùng reply, không tải lại list.

## 5. Minh kiểm tra trên tích hợp thật

1. Áp các đoạn trên vào file chung, giữ nguyên routes đang được tích hợp từ PR khác.
2. Build rồi mở/reload trực tiếp `/executive/applications` và URL có filters/page/applicationId ở 360/768/1280. Drawer nằm bên cạnh ở desktop, xếp dưới list trên màn hẹp, không overlay.
3. Signed out → actual Sign in → URL cũ; Applicant/Interviewer → home đúng vai, không gửi request C7. Header chỉ hiện Applications cho Executive.
4. Chạy mock normal/slow/error/empty, Retry không reload; xem request log. Lần tải đầu có đúng bốn resource: campaigns, schedule, list, stats; drawer và binary chỉ tải khi cần. Search debounce 350 ms, request cũ bị hủy.
5. Kiểm tra C7 → C8 thật; Confirmed khóa ghi chú/quyết định; CSV, CV vẫn đọc được trong phạm vi quyền.
6. Ghi bằng chứng production vào PR rồi chuyển Ready nếu tiêu chí đã đạt. Minh review head cuối; Anh làm X1 sau merge. Không suy ra approval từ S3 hoặc S4.

## 6. Lịch sử brief/AI-LOG

S5 giữ prefix của main và nối nguyên vẹn entry/prompt 22 từ #78, 23 từ #79 trước entry/prompt 24 của phiên này. Không lấy code S4 vào nhánh S5. Khi các PR kia merge, giữ đúng một bản mỗi entry/prompt; không ghi đè hoặc xóa lịch sử. Nếu có conflict khi đồng bộ các PR đã push, tuân thủ `CLAUDE.md`: báo Minh, không tự giải quyết bằng rewrite/rebase/force push.
