# PROTOTYPE.md — ChốtĐơn PA#2

Status: decisions agreed at the team meeting on 2026-10-30; the pages are not built yet, so no test results are claimed.

## 1. Team
- Phạm Nhựt Anh — 24127014
- Nguyễn Tiến Minh — 24127079
- Nguyễn Trường Sơn — 24127233

## 2. How to open

Planned: open `index.html` directly from the repository folder. Proposed plain CSS requires no network connection. Confirm this after the pages exist.

## 3. Screens

| Proposed file | PA#1 screen | User task | Planned main-flow links |
|---|---|---|---|
| `index.html` | `docs/pa1/screen1.png` — create a sale session | Configure a session and review its sample details | `orders.html` |
| `orders.html` | `docs/pa1/screen2.png` — track orders | Review example orders and payment status | `summary.html` |
| `summary.html` | `docs/pa1/screen3.png` — summary | Review totals, options and recipients | `orders.html`, `index.html` |

Confirm filenames and additional links against the final pages; these links do not exist yet.

## 4. Changed since PA#1

Decided before implementation (each member adds the differences of their own page after building it):

| Difference from PA#1 | Pages | Why |
|---|---|---|
| The left sidebar (“Không gian Người bán”, “Luồng bán hàng”, “Định hướng sản phẩm”) is removed; the step bar in the header is the only navigation | all | At 360 px a sidebar would need JavaScript to open or would push the content down; the step bar already covers the three-step flow (team decision 2026-10-30) |
| A colour palette replaces the PA#1 greyscale (blue primary `#1d4ed8`, green/amber/red/blue status badges) | all | PA#1 wireframes were greyscale by design; colours show the main action and order status, every text pair is ≥ 4.5:1 |
| The single PA#1 file with a script that switches screens is split into three files linked with relative links | all | PA#2 requires three pages that work with JavaScript turned off |
| The order table, stat cards, option breakdown and recipient list are filled with 8 sample orders (`docs/sample-data.md`) instead of PA#1's empty state (“Chưa có đơn”, all counters 0) | `orders.html`, `summary.html` | Static data must show the layout with real content, including long items |
| “Chi tiết” opens an inline `<details>` disclosure instead of a dialog | `orders.html` | Works without JavaScript |

## 5. Not wired yet

Known so far (each member completes the list for their page):

| Control | Page | Treatment |
|---|---|---|
| + Thêm nhóm / Xóa nhóm | `index.html` | `<button type="button">`, no effect |
| Sao chép link đặt hàng | `orders.html` | `<button type="button">`, no effect |
| Xác nhận đơn / Từ chối (trả lại suất) / Gửi nội dung & giá để khách xác nhận | `orders.html` | `<button type="button">`, no effect; statuses are fixed sample data |
| Khách tra cứu đơn | `orders.html` | `<button type="button">`, no effect; the buyer's lookup screen is outside the three seller screens |
| Blocking “Chốt phiên” while orders are still pending | `orders.html` | Not checked; the link always opens `summary.html` |
| Xuất CSV / Xuất danh sách CSV / In phiếu | `summary.html` | `<button type="button">`, no effect |

## 6. CSS

Plain CSS, no framework, no network: shared `css/style.css` plus optional `css/<page>.css`. Spacing scale 4/8/12/16/24/32/48/64 px (`--space-1` to `--space-8`); mobile-first breakpoints 768 and 1024 px. Colour tokens and their contrast ratios are listed in `README.md`. Update this section to match the actual CSS.
