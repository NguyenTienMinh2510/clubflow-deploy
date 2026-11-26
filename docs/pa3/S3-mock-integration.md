# S3 #36 — module mock và handoff tích hợp

Ngày 25/11/2026 (UTC+7). Nhánh `mock/36-applications-assessments` tạo từ
`origin/main` tại `43b363e`. S1 #66 và S2 #68 đã merge.

## Trạng thái hiện tại — 26/11/2026

- `mock/applications-assessments.mjs` triển khai đủ 8 endpoint của 04 và 4 endpoint
  của 06, không đổi contract. Literal statistics/export đứng trước `:id`.
- #67 đã merge bằng `4612ba2`; issue A3 #30 đã đóng. Minh đã đăng ký S3 và
  truyền header qua server chung trong `6572f32` trên nhánh #74.
- #73 đã được Minh approve đúng head `74193d9` và merge bằng `6298cae`.
  Nhánh S3 đã merge `main` mới bằng `562afc4`, giữ đủ Prompt/entry 19 và 20.
- **Acceptance API trên nhánh tích hợp đã đạt:** server thật, seed nguyên trạng,
  checker 01–07 đạt 146/146, phủ 33/33 endpoint; 04 đạt 30/30 và 06 đạt 20/20.
  A3 + S3 regression đạt 39/39; hai lượt chuẩn/strict mỗi lượt 150 request,
  không 500. Đây chưa phải bằng chứng S3 trên `main`: #74 còn cần Minh approve
  head cuối và merge theo quy tắc. Không dùng COMMENT review làm approval.
- Không triển khai S4, client, API mới, auth, mode hay thuật toán M4.

## Điểm nối đã được Minh áp dụng vào `mock/server.mjs`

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

Minh đã nối hai điểm truyền header cùng registration; error mode chạy trước
handler nên cần header mặc định cho đường dẫn S3:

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

Không sửa `tools/contract-check.mjs`. Kiểm tra ngày 26/11 chạy trực tiếp
`mock/server.mjs` đã merge, không chèn registration hoặc dùng fixture final-04.
Khởi động server mới cho mỗi lượt chuẩn/strict; giữ nguyên seed.

```powershell
node --test mock/test/applications-assessments.test.mjs mock/test/campaign-setup.test.mjs
node mock/server.mjs
# Ở terminal khác, dùng đúng cổng của mock mới:
node tools/contract-check.mjs --base http://localhost:3001
# Dừng/khởi động lại mock trước lượt chẩn đoán strict:
node tools/contract-check.mjs --base http://localhost:3001 --strict-values
```

Kết quả lịch sử ngày 25/11 (bản ghép tạm, không phải main):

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

Ngày 26/11, strict trên server thật đã ghép vẫn đạt 143/146: đúng hai PDF và một
CSV có status 200, `problems: []`, chỉ có ghi chú body; cả 143 ví dụ JSON đạt.
Regression riêng xác minh transport PDF/CSV và bốn mode. Không đổi checker để
che chẩn đoán này. API branch đủ điều kiện chuyển Ready sau cập nhật tài liệu;
đóng #36 chỉ sau approval/merge. Chưa claim browser C1–C11 hoặc X1.
