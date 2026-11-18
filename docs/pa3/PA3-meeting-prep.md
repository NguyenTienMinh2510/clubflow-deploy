# PA#3 — Front end in React: kiến thức cần chuẩn bị & nội dung họp

| | |
|---|---|
| **Môn** | CSC13008 · 24KTPM1 · 7% điểm môn · 100 điểm |
| **Hạn nộp** | **Thứ Hai 30/11/2026, 22:00**. Trễ dưới 2 giờ: −20% · 2–24 giờ: −50% · hơn 24 giờ: không nhận |
| **Thành viên** | Phạm Nhựt Anh — 24127014 · Nguyễn Tiến Minh — 24127079 (điều phối) · Nguyễn Trường Sơn — 24127233 |
| **Tên file nộp** | `24127014-24127079-24127233_<điểm tự chấm>.zip` |
| **Tài liệu gốc** | `docs/pa3/PA3-rubric-react-front-end.pdf` (rubric = đề), `docs/clubflow/ClubFlow-final-project-brief.pdf` (bản mới), `docs/clubflow/ClubFlow_Business_Description-v1.1.docx` (đặc tả nghiệp vụ của product owner), `tools/contract-check-README.md` |
| **Lưu ý lịch** | IA#5 (REST API) hạn **Thứ Hai 23/11, 22:00**: kiến thức REST ở mục 4.7 dùng chung cho cả hai bài |

**Cách đọc:**

- **Phần 1–3:** ai cũng đọc trước buổi họp. PA#3 là gì, chấm thế nào, nộp gì.
- **Phần 4:** kiến thức mỗi người **phải tự học trước**. Mỗi mục có câu tự kiểm tra; trả lời được hết thì sẵn sàng.
- **Phần 5:** việc mỗi người mang tới họp.
- **Phần 6:** chương trình họp và các quyết định phải chốt.
- **Phần 7:** timeline theo ngày.
- **Phần 8:** danh sách task của từng người (sẽ thành GitHub issues).

---

## Phần 1. PA#3 là gì

### 1.1. Một câu tóm tắt

Làm **toàn bộ luồng chính của ClubFlow thành app React (Vite) trong `client/`**, cho cả 3 vai (Executive, Applicant, Interviewer). Mọi dữ liệu lấy từ **API**, và API đó phải **viết ra giấy trước** (`docs/api/`), rồi có **mock server** (`mock/server.mjs`) trả lời đúng như giấy, **sau đó** mới cho assistant nối màn hình vào.

### 1.2. Khác PA#2 ở đâu

| | PA#2 | PA#3 |
|---|---|---|
| Công nghệ | HTML + CSS tĩnh, tắt JS | React + Vite + React Router, **bật JS** |
| Phạm vi | 3 màn hình của Executive | 11 bước C1–C11, cả 3 vai, có đăng nhập |
| Dữ liệu | Viết thẳng trong HTML | **Cấm** viết trong component. Lấy hết từ API |
| Thứ tự làm | Trang nào cũng được | **Contract → mock → màn hình** (chấm bằng `git log`) |
| Nộp | 3 trang + `PROTOTYPE.md` | `client/` + `client/dist/` + `mock/` + `docs/api/` + `FRONTEND.md` |

### 1.3. Mười một bước phải chạy được (C1–C11)

Ví dụ dữ liệu theo brief mục 3.4: **Student A** nộp 2 vị trí **Content** và **Communications** → 2 đơn riêng **A01** và **A02**. Một chiến dịch, một mốc thời gian trên mọi màn hình.

| Bước | Ai | Phải chạy được |
|---|---|---|
| C1 | Khách | Xem chiến dịch đã publish (mô tả, ngày, hướng dẫn, ban, vị trí, quota, yêu cầu). Bấm Apply thì bị yêu cầu đăng nhập |
| C2 | Mọi vai | Đăng nhập bằng tài khoản demo, vào đúng trang chủ của vai, đăng xuất |
| C3 | Executive | Tạo chiến dịch: thông tin, ngày mở/đóng, hướng dẫn, ban và vị trí (thêm/xoá dòng). Save as Draft, Preview Campaign, Publish Campaign. Publish thiếu trường hoặc ngày vô lý → ở lại, báo lỗi đúng chỗ |
| C4 | Executive | Thiết lập phỏng vấn: gán interviewer cho vị trí, giờ rảnh, chọn phòng, độ dài slot (15/20/30 phút) |
| C5 | Applicant | Nộp đơn: thông tin SV, CV PDF ≤ 5 MB, statement ≤ 300 từ, chọn giờ rảnh. Nộp vị trí thứ 2 được; nộp lại cùng vị trí → mở đơn cũ; chiến dịch đã đóng → báo lỗi và giữ dữ liệu đã nhập |
| C6 | Applicant | My applications: mỗi đơn một dòng, trạng thái, giờ/phòng phỏng vấn khi lịch đã chốt, kết quả khi đã công bố. Chỉ thấy đơn của mình |
| C7 | Executive | Duyệt đơn: thống kê, tìm, lọc, sắp xếp, phân trang, xuất CSV; drawer CV + statement **bên cạnh** list; ghi chú nội bộ; Shortlist/Reject chỉ đổi đơn đó; đóng drawer giữ bộ lọc |
| C8 | Executive | Xếp lịch: chọn ngày, khung giờ, độ dài → tạo nháp. Mỗi dòng Proposed / Unassigned (có lý do) / Conflict (nêu trùng với gì). Edit, Resolve, + Assign Slot; Save Changes; xuất bảng |
| C9 | Executive | Approve & Confirm Schedule: tóm tắt; từ chối nếu còn Unassigned/Conflict và nêu tên; chốt xong thì chỉ đọc, hiện trạng thái Confirmed |
| C10 | Interviewer | Chỉ thấy buổi phỏng vấn được gán và CV của những đơn đó; mỗi buổi một bản đánh giá |
| C11 | Executive → Applicant | Executive ghi Pass/Fail từng đơn rồi công bố; applicant thấy kết quả trên đơn + thông báo trong app |

---

## Phần 2. Rubric giải thích dễ hiểu

### 2.1. Thầy chấm thế nào

Thầy **không chạy `npm`**. Thầy:

1. Chạy `node mock/server.mjs` trong container **không có mạng**.
2. Phục vụ `client/dist/` bằng server tĩnh, chuyển `/api` sang mock.
3. Script đăng nhập bằng từng tài khoản demo **qua màn hình sign-in của mình** (điền ô email/text, ô password, bấm submit).
4. Mở **trực tiếp** từng route trong bảng Routes của `FRONTEND.md` ở 360/768/1280 px.
5. Restart mock ở chế độ `slow`, `error`, `empty` rồi mở lại các màn hình dữ liệu.
6. Script đi C1–C11 bằng cách bấm các nút có tên như brief (Publish Campaign, Shortlist Candidate…).
7. So log request của mock với contract; chạy `contract-check.mjs` gửi mọi ví dụ trong `docs/api/` vào mock mới khởi động.
8. Chạy W3C trên HTML đã render.

→ Hệ quả: **`client/dist/` phải build sau lần sửa cuối**; màn hình nào chỉ có dữ liệu sau khi bấm từ màn hình trước = bị coi là trống.

### 2.2. Chín tiêu chí

| # | Tiêu chí | Điểm | Mất điểm thường gặp |
|---|---|---:|---|
| 1 | Toàn bộ luồng chính bằng React | 25 | Thiếu bước; A01 và A02 ảnh hưởng nhau; còn lỗi trong *Fix these* |
| 2 | Routing, đăng nhập, state dùng chung | 10 | Route vỡ khi reload; đăng nhập xong không quay lại trang định vào; vai đọc từ URL thay vì token; list phải reload mới thấy thay đổi |
| 3 | Dữ liệu từ API: loading, lỗi, rỗng | 10 | Màn trắng khi loading; lỗi không có Retry; chế độ `empty` vẫn còn số; gọi API lặp; search gửi request mỗi phím |
| 4 | Form | 10 | Lỗi dồn hết lên đầu form; không hiện lỗi 400 của API; mất dữ liệu sau lỗi; bấm submit 2 lần gửi 2 request |
| 5 | Contract và mock | 15 | Contract commit **cùng lúc hoặc sau** code; sửa contract cho khớp code mà không ghi `## Changes`; mock cần `npm install`; ví dụ trả về sai |
| 6 | Responsive, semantic, hợp lệ | 5 | Như PA#2: tràn ngang, nút < 44 px, lỗi W3C |
| 7 | Brief và rules file | 10 | `brief.md` là tóm tắt viết sau thay vì prompt thật; thiếu ràng buộc (chỉ gọi endpoint trong contract, không sửa `docs/api/`/`mock/`…) |
| 8 | AI-LOG.md | 10 | Changed/Rejected toàn "none"; cần **ít nhất 2 entry** ghi assistant làm sai + check nào bắt được |
| 9 | Lịch sử commit | 5 | Contract đến cùng code; một commit nhiều bước; message "update" |

### 2.3. Tự chấm

Giống PA#2: lệch trong ±10 không bị trừ; tự chấm cao hơn 11–20 điểm: −3; 21–30: −6; hơn 30: −10. Tiêu chí nào khai mà không có dòng bằng chứng thì tính là chưa làm.

---

## Phần 3. Nộp những gì

```text
24127014-24127079-24127233_<điểm>/
├── .git/                     ← bắt buộc
├── client/                   ← app React (Vite)
│   ├── src/
│   ├── dist/                 ← build sau lần sửa cuối, bắt buộc có trong zip
│   ├── package.json, package-lock.json, vite.config.js
│   └── (KHÔNG có node_modules/)
├── mock/
│   ├── server.mjs            ← chỉ module có sẵn của Node
│   └── data/                 ← dữ liệu khởi đầu
├── docs/api/                 ← contract: README.md + mỗi resource một file
├── tools/contract-check.mjs  ← tool thầy dùng (để tự chạy thử)
├── CLAUDE.md                 ← rules file, cập nhật cho React + contract
├── FRONTEND.md               ← 7 mục bắt buộc
├── brief.md                  ← prompt PA#3 (thay bản PA#2)
├── AI-LOG.md                 ← giữ PA#2 ở trên, thêm "## PA#3"
└── SELF_ASSESSMENT_REPORT.md ← cho PA#3
```

Zip **chính thư mục** (không dùng Download ZIP của GitHub, `git archive` hay clone: các cách đó mất `.git` hoặc `dist/`). Tất cả file Markdown nộp viết **tiếng Anh**; chữ trên màn hình có thể tiếng Việt.

**`FRONTEND.md` có 7 mục:** Team · How to run it · Demo accounts (`exec`, `studentA`, `int-content`, `int-comms`) · Routes (đường dẫn, vai, bước C, endpoint gọi) · Product owner decisions · Libraries · Not done.

---

## Phần 4. Kiến thức mỗi người phải tự học trước buổi họp

Không ai phải tự gõ code, nhưng **phải đọc hiểu và kiểm tra được** những gì assistant viết, và có thể bị hỏi giải thích bất kỳ dòng nào trên lớp. Mỗi mục: học gì → câu tự kiểm tra.

### 4.1. React cơ bản

- Component là hàm trả về JSX; props truyền từ cha xuống con.
- `useState`: dữ liệu thay đổi thì giao diện vẽ lại.
- `useEffect`: chạy việc phụ (gọi API) sau khi vẽ; mảng phụ thuộc `[]` quyết định khi nào chạy lại; hàm dọn dẹp (cleanup).
- Danh sách: `.map()` + `key` ổn định (dùng `id`, không dùng index).
- Ở chế độ dev, React StrictMode chạy effect **2 lần** → thấy 2 request trong log mock khi `npm run dev` là bình thường; bản build thì không.

**Tự kiểm tra:** Vì sao `useEffect(() => { load() })` (không có mảng phụ thuộc) làm mock bị gọi liên tục? `key` sai gây lỗi gì?

### 4.2. Vite và npm

- `npm ci` (cài đúng theo `package-lock.json`), `npm run dev` (chạy dev), `npm run build` (ra `dist/`), `npx vite preview` (chạy thử bản build).
- `vite.config.js`: `server.proxy` và `preview.proxy` chuyển `/api` sang `http://localhost:3001`. Thiếu `preview.proxy` thì bản build không gọi được mock.
- Front end chỉ gọi đường dẫn **tương đối** `/api/...`, không bao giờ `http://localhost:3001/...`.

**Tự kiểm tra:** Chạy được app từ `dist/` với mock không? Vì sao cấm ghi `http://localhost:3001` trong code?

### 4.3. React Router

- `BrowserRouter` (đường dẫn đẹp `/applications/A01`) hoặc `HashRouter` (`/#/applications/A01`). Thầy phục vụ mọi path không phải file về `index.html`, nên `BrowserRouter` dùng được.
- `<Routes>`, `<Route path="/applications/:id">`, `useParams`, `<Link>` (thành `<a href>`), `useNavigate`.
- **Route bảo vệ:** chưa đăng nhập → `<Navigate to="/signin" state={{ from: location }} />`; đăng nhập xong quay về `from`.
- Sai vai → màn "không có quyền". Path lạ → trang Not found (`path="*"`).
- Mỗi route phải **mở trực tiếp được** (gõ URL, reload) và tự tải dữ liệu, không phụ thuộc màn trước.

**Tự kiểm tra:** Mở thẳng `/applications/A01` khi chưa đăng nhập thì đi đâu, và sau khi đăng nhập về đâu? Nút Back của trình duyệt có hoạt động không?

### 4.4. Đăng nhập bằng Context + hook

- `AuthContext` giữ `user` và `token`; hook `useAuth()` để đọc. Đăng xuất xoá cả hai.
- Mọi request sau đăng nhập gửi header `Authorization: Bearer <token>`. Nên có **một hàm `api()` dùng chung** tự gắn header và đọc lỗi.
- Vai (`role`) lấy từ **câu trả lời đăng nhập/token**, không lấy từ URL hay checkbox.
- Giữ token qua reload: lưu `localStorage` khi đăng nhập. Token của mock dạng `token-<userId>` vẫn dùng được sau khi mock restart.

**Tự kiểm tra:** Đăng xuất xong bấm Back có còn xem được trang Executive không?

### 4.5. Lấy dữ liệu: 3 trạng thái bắt buộc

- Mỗi màn có dữ liệu phải có: **loading** (chế độ `slow`), **lỗi + nút Retry** (chế độ `error`; Retry tải lại **không reload trang**), **rỗng** (chế độ `empty`: hiện thông báo, số đếm về 0).
- Số đếm (thống kê, 5 Proposed + 2 Conflict…) **tính từ dữ liệu API trả về**, không gõ tay.
- Một màn gửi **một request cho mỗi thứ nó tải**; ô search phải **debounce** (chờ ~300 ms sau phím cuối) hoặc huỷ request cũ bằng `AbortController`.
- Sau một hành động (Shortlist, Save draft) màn cập nhật từ **câu trả lời của API**, không reload trang.

**Tự kiểm tra:** Ở chế độ `empty`, màn của mình còn chỗ nào hiện số khác 0 không? Gõ "Nguyen" vào ô tìm thì mock nhận mấy request?

### 4.6. Form

- Mỗi input có `<label htmlFor>` nhìn thấy được.
- Kiểm tra trước khi gửi theo **đúng giới hạn trong contract**; sau lần bấm đầu, lỗi hiện **cạnh từng ô** và gắn bằng `aria-describedby` + `aria-invalid` (Tab tới ô thì nghe được lỗi), kể cả ô trong các dòng vị trí của C3.
- API trả `400` với lỗi từng trường → hiện đúng vào ô tương ứng. Lỗi xong vẫn giữ dữ liệu đã nhập.
- Nút submit **khoá** khi đang gửi (chống gửi 2 lần).
- Form nộp đơn chặn trước khi gửi: file không phải PDF, file > 5 MB, statement > 300 từ.
- Upload file: `FormData` + `multipart/form-data`.

**Tự kiểm tra:** Đếm số từ của statement thế nào cho đúng (nhiều dấu cách, xuống dòng)? Lỗi `400` từ API ánh xạ vào ô nào?

### 4.7. REST API và contract (dùng chung với IA#5)

- Method: `GET` đọc, `POST` tạo, `PATCH`/`PUT` sửa, `DELETE` xoá. Path theo resource: `/api/applications/:id`.
- Status: `200` OK, `201` tạo xong, `400` dữ liệu sai (kèm lỗi từng trường), `401` chưa đăng nhập, `403` sai vai, `404` không có, `409` trùng (nộp lại cùng vị trí, sửa lịch đã chốt).
- **Một dạng lỗi duy nhất** cho cả API, ví dụ `{"error": {"code": "...", "message": "...", "fields": {...}}}`.
- File contract mỗi endpoint ghi: ai được gọi; tham số path/query; body (kiểu, bắt buộc, giới hạn); câu trả lời thành công; mọi câu trả lời lỗi; **ít nhất một ví dụ** là cặp khối ```` ```http ```` (request rồi answer). Token viết `{{token:studentA}}`; `…` nghĩa là "bất kỳ".
- `contract-check.mjs` gửi ví dụ theo thứ tự: `README.md` trước, rồi các file theo bảng chữ cái, từ trên xuống, **vào một mock vừa khởi động** → ví dụ phải chạy đúng theo thứ tự đó (đánh số file `01-auth.md`, `02-...`). Nó so **status** và **tên trường** (thừa hay thiếu trường đều FAIL).
- Mỗi file có `## Changes` ở cuối: khi front end đã gọi endpoint, mọi thay đổi sau đó ghi ngày, đổi gì, vì sao.

**Tự kiểm tra:** Đọc `tools/contract-check-README.md` và giải thích vì sao chạy `contract-check` hai lần liên tiếp trên cùng một mock thường FAIL.

### 4.8. Mock server bằng Node thuần

- `node mock/server.mjs`, cổng `PORT` (mặc định 3001), không `npm install`, chỉ `node:http`, `node:fs`…
- `MOCK_MODE=normal|slow|error|empty`. Trên Windows PowerShell: `$env:MOCK_MODE='slow'; node mock/server.mjs`. Git Bash: `MOCK_MODE=slow node mock/server.mjs`.
- Dữ liệu khởi đầu trong `mock/data/`; thay đổi giữ trong bộ nhớ, restart là về ban đầu.
- Mock in một dòng cho mỗi request: method, path, status. Đọc log này để bắt request lặp hoặc request không có trong contract.
- Mock phải tạo được mọi trạng thái các bước cần: publish thất bại, nộp trùng, nháp có Proposed + Unassigned + Conflict, chốt lịch bị từ chối, lịch đã chốt.

**Tự kiểm tra:** Chạy mock 4 chế độ và gọi `curl -i http://localhost:3001/api/...` thấy khác nhau thế nào?

### 4.9. Git cho PA#3 (rất quan trọng, chấm bằng `git log`)

- Thứ tự commit: **contract của endpoint → mock của endpoint → code màn hình gọi nó**. Không bao giờ commit chung.
- **Commit trước mỗi lần nhờ assistant**, để mỗi thay đổi của nó là một diff riêng.
- Sau mỗi lần assistant sửa: `git diff -- docs/api mock`. Có thay đổi mình không yêu cầu → từ chối, ghi vào AI-LOG (Rejected).
- Mỗi bước hoặc nhóm bước ít nhất một commit, message nói rõ đổi gì. Commit bằng tên/email của chính mình (`git config user.name/user.email`, email sinh viên).

### 4.10. Giữ từ PA#2 và thêm Motion

- Vẫn như PA#2: 360/768/1280 không tràn ngang, nút ≥ 44 px, landmark, một `<h1>` mỗi màn, `<button>` cho hành động, `<a href>` cho chuyển trang, W3C 0 lỗi (copy HTML đã render từ DevTools).
- Motion (`motion/react`): đọc mục *PA#3 — design and motion* trong `CLAUDE.md`. Ngắn, chỉ opacity/transform, `MotionConfig reducedMotion="user"`.

---

## Phần 5. Mỗi người mang gì tới họp

### 5.1. Việc chung — cả 3 người

1. Đọc Phần 1–4 tài liệu này, rubric PA#3 và brief mới (mục 3 và 4).
2. Cài **Node 18 trở lên** (`node --version`), pull repo, chạy thử `node mock/server.mjs` và `npm ci` + `npm run dev` trong `client/` khi Minh đã đẩy khung.
3. Đặt `git config --global user.email "<MSSV>@student.hcmus.edu.vn"`. **Sơn** đổi từ email noreply sang email sinh viên (zip mang theo email trong commit, không mang tài khoản GitHub).
4. Trả lời được các câu **Tự kiểm tra** ở Phần 4.

### 5.2. Phân công đề xuất (chốt trong họp)

Mỗi người sở hữu **các bước** và **file contract** của phần mình, làm theo thứ tự contract → mock → màn hình.

| Người | Bước | Resource / file contract | Chuẩn bị trước họp |
|---|---|---|---|
| **Phạm Nhựt Anh** | C1, C3, C4 | campaigns, positions, interviewers, rooms | Liệt kê endpoint cần cho C1/C3/C4 (method, path, vai, body chính); các lỗi khi Publish (thiếu trường, ngày vô lý) |
| **Nguyễn Trường Sơn** | C5, C6, C7, C10 | applications, CV upload, notes, assessments | Liệt kê endpoint cho nộp đơn, list/filter/sort/phân trang/CSV, Shortlist/Reject, đánh giá; các lỗi 400/409 (nộp trùng, chiến dịch đóng) |
| **Nguyễn Tiến Minh** | C2, C8, C9, C11 + phần chung | auth, schedule, results, notifications | Khung `client/` + `mock/` + contract `01-auth.md`; endpoint cho tạo nháp/sửa/chốt lịch, công bố kết quả, thông báo |

### 5.3. Câu hỏi cho product owner (gom trước họp)

Mỗi người ghi những chỗ brief để ngỏ trong phần mình, ví dụ:

- Applicant thấy gì sau khi bị Reject (trước và sau khi công bố kết quả)?
- Đơn bị Reject có được nộp lại vị trí đó không?
- Interviewer có thấy statement và đơn khác của cùng sinh viên không?
- Thông báo trong app: chỉ khi công bố kết quả, hay cả khi lịch được chốt?
- **Đã có trả lời (18/11), không cần hỏi lại:** product owner đã trả lời hai lượt hỏi của nhóm khác dưới bài đăng; tóm tắt và link ở `FRONTEND.md` → *Product owner decisions*. Mỗi người **đọc kỹ phần liên quan tới task của mình trước khi viết contract**:
  - Anh (A1, A2): Executive được sửa chiến dịch đã Published, thêm vị trí, đổi quota, gia hạn hoặc **đóng nhận đơn sớm**; ngày phỏng vấn và các khung giờ khoá khi có đơn hợp lệ đầu tiên; giờ Việt Nam, đóng đúng mốc giờ.
  - Sơn (S1, S2): form nộp đơn có 5 trường bắt buộc (họ tên, MSSV, khoa, email, SĐT; điền sẵn từ tài khoản, chỉ sửa được email và SĐT); ứng viên chọn **ít nhất 3 khung giờ** trong danh sách CLB đưa ra; bị loại vòng CV thì thấy "Rejected at CV screening" kèm lý do nếu có; đánh giá chỉ cần nhận xét, điểm 1–5 và đề xuất Pass/Fail là tuỳ chọn.
  - Minh (M1, M2): xếp lịch First-Fit theo thứ tự nộp, khung sớm nhất trước, interviewer và phòng theo thứ tự cố định; Pass/Fail được ghi dù thiếu đánh giá (hiện cảnh báo); công bố kết quả **một lần cho cả chiến dịch** khi mọi đơn Shortlisted đã có Pass/Fail; thông báo chỉ trong app.
- **Dữ liệu `mock/data/` đã sửa theo trả lời (18/11):** chiến dịch có 9 khung giờ CLB đưa ra (`interviewWindows`, 20 phút, 09:00–12:00 ngày 07/11); mỗi đơn lưu `windowIds` (ít nhất 3 khung; A08 chỉ 11:00–12:00 nên vẫn Unassigned) và email/SĐT riêng của đơn; tài khoản ứng viên có `faculty`, `phone`; `mock/data/clock.json` đặt "hôm nay" của mock là `2026-10-20T10:00:00+07:00` (đang nhận đơn). Anh dùng `clock.json` trong A1 khi kiểm tra mở/đóng đơn.
- Câu hỏi mới chỉ đăng khi đặc tả và các trả lời trên chưa nói tới; đọc hết trước khi hỏi.

Đăng dưới bài *ClubFlow — questions for the product owners* trên group FB, bắt đầu bằng `#WAD24KTPM1`. Mọi quyết định dùng tới phải dẫn link trong `FRONTEND.md`.

---

## Phần 6. Buổi họp

### 6.1. Chương trình (~60 phút)

1. (5') Minh tóm tắt rubric và khung repo đã dựng.
2. (10') Mỗi người trả lời 2–3 câu tự kiểm tra ở Phần 4 (để biết ai cần hỗ trợ phần nào).
3. (20') Chốt các quyết định ở 6.2.
4. (15') Đi qua Phần 8: mỗi người xác nhận task, hạn, và danh sách endpoint của mình; thống nhất dạng lỗi và tên trường dùng chung.
5. (10') Chốt timeline (Phần 7) và phụ thuộc giữa task (8.5); câu hỏi PO, ai đăng.

### 6.2. Quyết định phải chốt (có đề xuất sẵn)

| Quyết định | Đề xuất | Lý do |
|---|---|---|
| Phân công | Như 5.2 | Mỗi người giữ resource riêng → contract không đụng nhau |
| Dữ liệu mẫu | **Đã chốt (Minh, 18/11):** giữ SAB Recruitment 2026 (Sep 15 → Oct 30 → Nov 7); vị trí *Design & Media* đổi thành **Communications Officer**; Student A = Nguyễn Hoài An (A01 Content, A02 Communications); `mock/data/` đã theo | Rubric bắt buộc `int-content`, `int-comms` và Student A nộp Content + Communications |
| Chiến dịch mở hay đóng | **Đã chốt theo product owner (Q-03, 18/11):** một chiến dịch; mock coi hôm nay là trong thời gian nhận đơn; Executive được **đóng nhận đơn sớm** → sau đó C5 báo lỗi chiến dịch đã đóng, C9 được chốt lịch. Anh đưa vào contract `02-campaigns.md` (A1) | C5 cần chiến dịch mở, C9 cần đã đóng; rubric bắt buộc một chiến dịch nên không dùng 2 chiến dịch |
| Trạng thái đơn | **Đã chốt (18/11):** giá trị trong API `submitted`, `shortlisted`, `rejected` (kết quả cuối `pass`/`fail` riêng); chữ hiển thị theo đặc tả: **Pending Review**, Shortlisted, Rejected; đơn bị loại vòng CV hiện "Rejected at CV screening" ở phía ứng viên | Rubric C6 dùng các từ này; chữ hiển thị theo đặc tả v1.1 và trả lời Q6 của product owner |
| Dạng lỗi | `{"error": {"code", "message", "fields"}}` | Một dạng cho cả API, `fields` để hiện lỗi từng ô |
| Router | `BrowserRouter` | Đường dẫn đẹp; server của thầy đã hỗ trợ |
| CSS | CSS thường, dùng lại token màu/spacing/font Inter từ PA#2 | Không cần học framework mới; đã đạt tương phản |
| Thư viện form | Không dùng (form tự viết) — hoặc `react-hook-form` nếu cả nhóm muốn | Ít dependency; rubric không bắt buộc |
| Animation | Motion (đã ghi trong `CLAUDE.md`) | |
| Ngôn ngữ giao diện | Tiếng Anh như PA#2 | Script của thầy bấm nút theo tên trong brief |

### 6.3. Biên bản (điền trong họp)

| Mục | Chốt | Người phụ trách |
|---|---|---|
| Phân công | | |
| Dữ liệu mẫu / "hôm nay" của mock | | |
| Dạng lỗi, tên trường chung | | |
| Thư viện | | |
| Câu hỏi PO + người đăng | | |
| Timeline (Phần 7) | | |
| Task từng người (Phần 8) | | |

---

## Phần 7. Timeline

Mốc cứng: **họp 19/11**, **chốt contract 21/11**, **chốt mock 22/11** (trước IA#5 hạn 23/11), **chạy hết C1–C11 ngày 28/11**, **nộp 30/11 trước 20:00**.

| Ngày | Giai đoạn | Anh | Sơn | Minh | Xong khi |
|---|---|---|---|---|---|
| T4 18/11 | Khung repo | Đọc tài liệu này | Đọc tài liệu này | Dựng khung, gửi tài liệu họp ✓ | Khung đã push |
| T5 19/11 | **Họp** + bắt đầu contract | T0, rồi A1 | T0, rồi S1 | Chủ trì họp; M1 | Biên bản 6.3 điền xong; PO đã hỏi |
| T6 20/11 | Contract | A1, A2 | S1, S2 | M1, M2 | Mỗi file contract có bảng endpoint + ví dụ |
| T7 21/11 | **Chốt contract** | Sửa theo góp ý | Sửa theo góp ý | Duyệt mọi file, gộp vào bảng `README.md` | Contract đã commit; `contract-check` đọc được mọi ví dụ |
| CN 22/11 | **Chốt mock** | A3 | S3 | M3, M4 | `contract-check` 0 FAIL trên mock mới; 4 chế độ chạy |
| T2 23/11 | IA#5 (hạn 22:00) | — | — | M5 (sign-in, nếu kịp) | — |
| T3 24/11 | Màn hình | A4 (C1) | S4 (C5) | M5 (C2) | Route mở trực tiếp được |
| T4 25/11 | Màn hình | A5 (C3) | S4 (C6), S5 (C7) | M6 (C8) | |
| T5 26/11 | Màn hình | A5 (C3) | S5 (C7) | M6 (C8), M7 (C9) | |
| T6 27/11 | Màn hình | A6 (C4) | S6 (C10) | M8 (C11) | Mỗi bước qua 4 chế độ mock, 3 độ rộng |
| T7 28/11 | **Ghép + cross-check** | Kiểm tra phần Sơn (X1) | Kiểm tra phần Minh (X2) | Kiểm tra phần Anh (X3); đi C1–C11 | Đi hết C1–C11 với 4 tài khoản demo |
| CN 29/11 | Sửa lỗi + tài liệu | Sửa lỗi cross-check; log | Sửa lỗi cross-check; log | M9: `FRONTEND.md`, gộp brief/log, tự chấm, build `dist/` | Checklist Phụ lục A đạt |
| T2 30/11 | **Nộp** | Xác nhận | Xác nhận | Zip + nộp trước 20:00 | Đã nộp |

Trễ mốc nào thì báo trong nhóm **trong ngày**, không đợi đến 28/11.

## Phần 8. Danh sách task

Mỗi task = một GitHub issue (Minh tạo sau họp, gán người, hạn như Phần 7). Thứ tự bắt buộc: **contract (commit) → mock (commit) → màn hình**. Mỗi task màn hình xong khi: route mở trực tiếp được, có loading/lỗi + Retry/rỗng, 360/768/1280 không tràn, form đúng mục 4.6, brief + AI-LOG của mình đã commit.

File contract đánh số theo thứ tự luồng (để `contract-check` chạy đúng thứ tự trên mock mới): `01-auth` (Minh, đã có) → `02-campaigns` (Anh) → `03-interview-setup` (Anh) → `04-applications` (Sơn) → `05-schedule` (Minh) → `06-assessments` (Sơn) → `07-results` (Minh).

### 8.1. Cả nhóm

| ID | Task | Hạn | Xong khi |
|---|---|---|---|
| T0 | Đọc tài liệu này + rubric; cài Node ≥ 18; `git config` email sinh viên (Sơn đổi từ noreply); chạy thử `node mock/server.mjs`, `npm ci` + `npm run dev` | 19/11, trước họp | Trả lời được câu tự kiểm tra Phần 4 |
| T1 | Gom câu hỏi PO phần mình, đưa Minh đăng | 19/11 | Câu hỏi đã đăng trên group |

### 8.2. Phạm Nhựt Anh — C1, C3, C4

| ID | Task | Hạn | Xong khi |
|---|---|---|---|
| A1 | Contract `02-campaigns.md`: xem chiến dịch đã publish (khách), đọc/lưu nháp, Preview, Publish, **Close Applications** (đóng nhận đơn sớm) (lỗi 400 từng trường kể cả `positions[i].…`, ngày vô lý), thêm/xoá vị trí | 21/11 | Commit; ví dụ cho mọi endpoint và mọi lỗi |
| A2 | Contract `03-interview-setup.md`: interviewer ↔ vị trí, giờ rảnh, chọn phòng từ danh sách, độ dài slot 15/20/30 | 21/11 | Commit |
| A3 | Mock cho A1, A2 trong `mock/server.mjs` (+ dữ liệu `mock/data/`) | 22/11 | `contract-check` PASS 02, 03 |
| A4 | Màn C1: trang chiến dịch công khai, Apply → đăng nhập (được dùng `design-taste-frontend` + Motion mở đầu) | 24/11 | Mở `/` hoặc `/campaign` khi chưa đăng nhập |
| A5 | Màn C3: form chiến dịch + dòng vị trí thêm/xoá; Save as Draft, Preview Campaign, Publish Campaign; lỗi cạnh từng ô | 26/11 | Publish thiếu trường ở lại màn và báo đúng ô |
| A6 | Màn C4: thiết lập phỏng vấn | 27/11 | Lưu xong màn cập nhật từ câu trả lời API |
| X1 | Cross-check phần Sơn (C5–C7, C10) theo Phụ lục A, comment vào issue | 28/11 | Comment có kết quả từng mục |

### 8.3. Nguyễn Trường Sơn — C5, C6, C7, C10

| ID | Task | Hạn | Xong khi |
|---|---|---|---|
| S1 | Contract `04-applications.md`: nộp đơn (upload `curl` multipart; PDF ≤ 5 MB; statement ≤ 300 từ; 409 nộp trùng → trả đơn cũ; chiến dịch đóng), đơn của tôi, danh sách (tìm/lọc/sắp xếp/phân trang), một đơn, CV, ghi chú, Shortlist/Reject, xuất CSV, thống kê | 21/11 | Commit; ví dụ A01/A02 tách biệt |
| S2 | Contract `06-assessments.md`: buổi phỏng vấn được gán của interviewer, CV của đơn được gán (403 đơn khác), gửi một đánh giá mỗi buổi | 21/11 | Commit |
| S3 | Mock cho S1, S2 | 22/11 | `contract-check` PASS 04, 06 |
| S4 | Màn C5 (form nộp đơn, chặn PDF/5 MB/300 từ trước khi gửi) và C6 (đơn của tôi) | 25/11 | Nộp vị trí thứ 2 được; nộp lại mở đơn cũ |
| S5 | Màn C7: list + drawer bên cạnh, ghi chú, Shortlist/Reject, CSV, Continue to Interview Scheduling; đóng drawer giữ bộ lọc | 26/11 | Shortlist A01 không đổi A02; search có debounce |
| S6 | Màn C10: lịch của interviewer + CV + form đánh giá | 27/11 | `int-content` không thấy đơn Communications |
| X2 | Cross-check phần Minh (C2, C8, C9, C11) | 28/11 | Comment có kết quả từng mục |

### 8.4. Nguyễn Tiến Minh — C2, C8, C9, C11 + phần chung

| ID | Task | Hạn | Xong khi |
|---|---|---|---|
| M0 | Khung repo, rules, contract auth, mock khung, `client/`, tài liệu họp | 18/11 | ✓ Đã push |
| M1 | Contract `05-schedule.md`: tạo nháp (ngày, khung giờ, độ dài), dòng Proposed/Unassigned (lý do)/Conflict (trùng với gì), Edit/Resolve/+ Assign Slot, Save Changes, xuất bảng, Approve & Confirm (409 nêu tên đơn Unassigned/Conflict), trạng thái Confirmed chỉ đọc | 21/11 | Commit |
| M2 | Contract `07-results.md`: ghi Pass/Fail, công bố, thông báo trong app của applicant | 21/11 | Commit |
| M3 | Duyệt contract của Anh, Sơn; gộp bảng endpoint vào `docs/api/README.md` | 21/11 | Bảng đủ, `contract-check` không còn endpoint thiếu ví dụ |
| M4 | Mock cho M1, M2 | 22/11 | `contract-check` toàn bộ 0 FAIL trên mock mới |
| M5 | Phần chung + C2: `AuthContext`/`useAuth`, route bảo vệ (quay về trang định vào), chặn sai vai, màn Sign in, layout + trang chủ theo vai, đăng xuất | 24/11 | Script của thầy đăng nhập được bằng 4 tài khoản |
| M6 | Màn C8: tạo nháp, bảng lịch, Edit/Resolve/+ Assign Slot, Save Changes, xuất bảng | 26/11 | Số Proposed/Conflict/Unassigned tính từ API |
| M7 | Màn C9: tóm tắt, từ chối có nêu tên, Confirmed chỉ đọc | 26/11 | Sau chốt: sửa và tạo lại bị khoá |
| M8 | Màn C11: Pass/Fail + công bố; applicant thấy kết quả + thông báo | 27/11 | Đi được từ Executive sang Applicant |
| X3 | Cross-check phần Anh (C1, C3, C4) | 28/11 | Comment có kết quả từng mục |
| M9 | `FRONTEND.md` (Routes, PO decisions, Libraries, Not done), gộp `brief.md`/`AI-LOG.md`, tự chấm, build `dist/`, zip, nộp | 29–30/11 | Nộp trước 20:00 30/11 |

### 8.5. Phụ thuộc giữa các task

- Màn hình của ai cũng cần **M5** (đăng nhập, route bảo vệ) → Minh xong M5 sớm nhất có thể; trước đó dùng route tạm không bảo vệ để làm giao diện.
- **S4** (nộp đơn) cần chiến dịch từ **A1**; **M1** (xếp lịch) cần đơn Shortlisted từ **S1** và interviewer/phòng từ **A2**; **S6** cần lịch đã chốt từ **M1**; **M2/M8** cần đánh giá từ **S2**.
- Vì vậy contract của cả nhóm phải chốt cùng ngày 21/11: các file đọc dữ liệu của nhau, ví dụ phải chạy được nối tiếp trên một mock mới.

## Phụ lục A. Tự kiểm tra trước khi nộp (giống cách thầy chấm)

1. `cd client && npm run build`
2. Terminal 1: `node mock/server.mjs` (mock mới khởi động).
3. Terminal 2 (thư mục gốc): `node tools/contract-check.mjs --base http://localhost:3001` → exit code `0`.
4. Restart mock. `cd client && npx vite preview`. Tắt mạng.
5. Đăng nhập bằng `exec`, `studentA`, `int-content`, `int-comms`; mở **trực tiếp** từng route trong bảng Routes ở 360/768/1280; chạy 2 dòng Console của PA#2.
6. Restart mock với `slow`, `error`, `empty`; mở lại các màn dữ liệu: có loading, có lỗi + Retry, có thông báo rỗng và số đếm = 0.
7. Đi C1–C11 với dữ liệu ví dụ; A01 và A02 không ảnh hưởng nhau.
8. W3C trên HTML đã render của các màn chính.

## Phụ lục B. Mẫu entry AI-LOG cho PA#3 (tiếng Anh)

```markdown
### P3-24127233-02 · Application list with filters (C7)

**Date / Time:** 2026-11-25.
**Tool:** Claude Code (model).
**Asked for:** Prompt 4 in brief: connect the review list to GET /api/applications as written in docs/api/03-applications.md.
**Kept:** List, filters, pagination; counts computed from the rows the API returns.
**Changed:** It typed the Shortlisted count as 8 in the component; in empty mode the card still said 8. Asked it to count the rows the API returns.
**Rejected:** It added a `status` query parameter to mock/server.mjs that the contract does not have (`git diff -- docs/api mock`). Reverted; added the parameter to the contract first, with a line in ## Changes.
**Checks:** MOCK_MODE=empty and slow; the mock's request log (one request per filter change); 360/768/1280.
**Commit:** `abc1234`.
```

## Phụ lục C. Thuật ngữ

| Từ | Nghĩa |
|---|---|
| Contract | Bản mô tả API bằng chữ: endpoint nào, ai gọi, gửi gì, nhận gì, lỗi gì |
| Mock | Server giả trả lời đúng như contract, dữ liệu cố định, không có DB |
| Endpoint | Một cặp method + path, ví dụ `GET /api/applications` |
| Token | Chuỗi chứng minh đã đăng nhập, gửi trong header `Authorization: Bearer …` |
| Proxy | Vite chuyển request `/api/...` của trình duyệt sang mock ở cổng 3001 |
| Debounce | Chờ người dùng ngừng gõ một lúc rồi mới gửi request |
| Route bảo vệ | Màn cần đăng nhập; chưa đăng nhập thì chuyển tới sign-in |
| `dist/` | Bản build của app, thứ thầy thực sự chấm |
