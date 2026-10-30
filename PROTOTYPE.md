# PROTOTYPE.md — ChốtĐơn PA#2

Status: setup draft. Proposed choices below require team confirmation; no implementation or test results are claimed yet.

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

Not yet recorded. After implementation, enumerate each visible difference, explain why, and link to supporting checks or decisions. Do not declare “nothing changed” before comparison.

## 5. Not wired yet

Static prototype: creating sessions, processing orders, payment, copy link, CSV export, printing, and any other controls outside the three-page flow require review and must not be represented as functioning services. List the actual unwired controls and their treatment once implemented.

## 6. CSS

Plain CSS, no framework, no network: shared `css/style.css` plus optional `css/<page>.css`. Spacing scale 4/8/12/16/24/32/48/64 px (`--space-1` to `--space-8`); mobile-first breakpoints 768 and 1024 px (to be confirmed by the team). Colour tokens and their contrast ratios are listed in `README.md`. Update this section to match the actual CSS.
