# FRONTEND.md — ClubFlow PA#3

## 1. Team

| Name | Student ID |
|---|---|
| Phạm Nhựt Anh | 24127014 |
| Nguyễn Tiến Minh | 24127079 |
| Nguyễn Trường Sơn | 24127233 |

## 2. How to run it

Node 18 or newer. From the repository root:

```sh
# terminal 1 — the mock API on http://localhost:3001 (no npm install)
node mock/server.mjs
# other modes: MOCK_MODE=slow | error | empty  (PowerShell: $env:MOCK_MODE='slow'; node mock/server.mjs)

# terminal 2 — the app
cd client
npm ci
npm run dev          # http://localhost:5173

# preview the build
npm run build
npx vite preview     # http://localhost:4173
```

Both `npm run dev` and `npx vite preview` forward `/api` to the mock (`client/vite.config.js`).

Check the contract against a freshly started mock: `node tools/contract-check.mjs --base http://localhost:3001`.

## 3. Demo accounts

| Name in examples | Role | E-mail | Password |
|---|---|---|---|
| exec | Executive | exec@clubflow.test | exec-demo |
| studentA | Applicant (A01 Content, A02 Communications) | studenta@clubflow.test | studenta-demo |
| int-content | Interviewer for Content | int-content@clubflow.test | int-content-demo |
| int-comms | Interviewer for Communications | int-comms@clubflow.test | int-comms-demo |
| int-events | Interviewer for Event Operations | int-events@clubflow.test | int-events-demo |

## 4. Routes

| Path | Role | Steps | Endpoints |
|---|---|---|---|
| `/` | anyone | — | none yet |

Any other path shows the not-found screen. Rows are added with each step.

## 5. Product owner decisions

None cited yet.

## 6. Libraries

| Library | Why |
|---|---|
| React + Vite | Required by the assignment |
| React Router (`react-router-dom`) | Routes for every screen, protected routes, Back button; `BrowserRouter` |
| Motion (`motion`) | Short transitions (drawer, status changes, notifications), off when the user prefers reduced motion |
| Plain CSS | Tokens, spacing scale and self-hosted Inter carried over from PA#2; no CSS framework |

## 7. Not done

Work in progress: no step C1–C11 is built yet. This section lists what still does not work at hand-in.
