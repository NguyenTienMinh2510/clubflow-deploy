# S3 #36 — module mock và handoff tích hợp

Ngày 25/11/2026 (UTC+7). Nhánh `mock/36-applications-assessments` tạo từ
`origin/main` tại `43b363e`. S1 #66 và S2 #68 đã merge.

## Trạng thái và blocker

- `mock/applications-assessments.mjs` triển khai đủ 8 endpoint của 04 và 4 endpoint
  của 06, không đổi contract. Literal statistics/export đứng trước `:id`.
- #67 vẫn OPEN ở `01862b43a2681d66e3d84aeca0635eecb70e32f5` khi bắt đầu.
  Không lấy merge ref tạm của GitHub làm bằng chứng đã merge.
- **Chưa hoàn tất acceptance trên main.** Chờ Anh merge #67 sau khi Minh xử lý
  verdict cũ, và Minh đăng ký S3 vào server chung. PR S3 giữ Draft đến khi nối
  thật và chạy lại checker trên mock mới. Không tự sửa server chung thuộc Minh.
- Không triển khai S4, client, API mới, auth, mode hay thuật toán M4.

## Thay đổi cần Minh áp dụng vào `mock/server.mjs`

Import factory:

```js
import { createApplicationRoutes } from './applications-assessments.mjs';
```

Trong `routes`, trước mọi route Applications/Interviews cũ nếu có:

```js
...createApplicationRoutes({
  db, ApiError, requireRole, now,
  getSchedule: scheduleOf,
  getResults: resultsOf,
  mode: MODE,
}),
```

Factory dùng đúng `now()`/`scheduleOf()`/`resultsOf()` của M4, không có store lịch,
đồng hồ hoặc final decision riêng. `getResults(id)` trả object nội bộ
`{status, publishedAt, decisions}` chứ không phải envelope HTTP `{results}`.
`db.assessments` được khởi tạo một lần nếu chưa có; M4 đọc `hasAssessment` từ
chính array này. Callback thiếu thì factory từ chối khởi tạo; data/time sai trả
500, không giả null hoặc cấp quyền. Quyền executive mặc định giới hạn campaign
đầu tiên của seed một CLB; có thể inject `canManageCampaign(user, campaign)`
nếu lớp scope chung được Minh mở rộng sau này.

Có hai điểm truyền header cần nối cùng registration vì serializer hiện tại
không chuyển header của handler sang JSON, còn error mode chạy trước handler:

```js
// Trong request callback, thay let headers = {}:
let headers = /^\/api\/(applications|interviews)(?:\/|$)/.test(url.pathname)
  ? { 'Cache-Control': 'private, no-store' } : {};

// Trong nhánh JSON cuối request callback, truyền cả headers:
res.writeHead(status, {
  ...headers,
  'Content-Type': 'application/json; charset=utf-8',
}).end(JSON.stringify(body));
```

Các reply S3 tự mang `Cache-Control: private, no-store`, cả lỗi quyền/validation
và lỗi canonical 500. PDF/CSV giữ Content-Type và Content-Disposition riêng.
`mock/data/cv.pdf` là PDF stand-in có chữ, phục vụ qua route bảo vệ; seed được
đệm whitespace trước xref và cập nhật startxref để số byte khớp metadata. CV upload giữ nguyên bytes
trong bộ nhớ. Không có public/static CV route.

## Kiểm chứng tái lập

Không sửa `tools/contract-check.mjs`. Harness tạo bản sao tạm trong thư mục temp,
ghép chính xác registration/header handoff ở trên, khởi động mock mới trên cổng
tự cấp rồi xoá bản sao sau khi dừng process. Không sửa source của Anh/Minh hay
seed ngoài thư mục tạm; không dùng fixture final-04 chuẩn bị sẵn.

```powershell
node --test mock/test/applications-assessments.test.mjs

# Đối chứng shared server hiện tại + S3 (chưa có A3):
node mock/test/s3-contracts.mjs

# Candidate tích hợp đúng HEAD A3 đã được review; cần có commit này local:
$env:S3_CAMPAIGN_REF = '01862b43a2681d66e3d84aeca0635eecb70e32f5'
node mock/test/s3-contracts.mjs
node mock/test/s3-contracts.mjs --strict-values
Remove-Item Env:S3_CAMPAIGN_REF
```

Kết quả đã quan sát trong phiên (bản ghép tạm, không phải main):

| Nguồn shared/A3 | Checker | 04 | 06 | Toàn bộ 01–07 |
|---|---|---|---|---|
| main `43b363e` + S3 | chuẩn | 30/30 | 9/20 | 64/146, 82 FAIL do thiếu A3 và chuỗi không Confirm được |
| A3 `01862b4` + S3 | chuẩn | 30/30 | 20/20 | 146/146, 0 FAIL, 33/33 endpoint có ví dụ |
| A3 `01862b4` + S3 | strict | 28/30 | 19/20 | 143/146; 3 FAIL chỉ là ghi chú body PDF/CSV |

Ở strict, cả 3 response PDF/CSV có status đúng, không có `problems`; checker
đánh ghi chú “example shows no body” thành FAIL. Không xoá body hoặc sửa checker
để che kết quả. Tất cả 143 ví dụ JSON đạt strict. Tests riêng kiểm tra bytes,
metadata, headers PDF và BOM/CRLF/escaping/CSV formula guard.

Suite `applications-assessments.test.mjs`: **19/19 PASS**. Fixture PDF đã render
và đọc chữ bằng PyMuPDF, kể cả bản seed 1.258.291 byte; parser không cần repair.
Không thêm dependency runtime của mock/client.

Request log chuỗi đủ 150 request, không response 500; đã đọc phần schedule,
assessment và results. Các test độc lập bao phủ normal/slow (~2 s)/error (500
trừ sign-in)/empty (nested array rỗng và số đếm 0), ownership/scope, Confirmed
assignment/qualification, thu hồi quyền trong lúc đọc body, exact-end bằng instant
UTC tương đương, concurrent first submit và assessment uniqueness, 300/301 từ,
5 MB, private note/public reason, A01/A02, late assessment không đổi final result.

Đây là bằng chứng candidate API, **không phải** full-chain PASS trên main, browser
C1–C11 hoặc X1. Sau khi Minh nối source thật và A3 merge, restart mock rồi chạy
`node tools/contract-check.mjs --base http://localhost:3001` với toàn bộ contracts;
chỉ khi acceptance thật đạt mới chuyển PR Ready và đóng #36 sau approval/merge.
