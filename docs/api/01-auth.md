# Auth

Sign-in for the three roles with the demo accounts in `FRONTEND.md`, sign-up with an e-mail and a password, and sign-up and sign-in with Google for students of the school. There is no password recovery.

## The user object

| Field | Type | Notes |
|---|---|---|
| `id` | string | `u-exec`, `u-studenta`, `u-int-content`, … |
| `name` | string | Full name |
| `email` | string | Sign-in e-mail |
| `role` | string | `executive`, `applicant` or `interviewer` |
| `studentId` | string | Applicants only: student ID, for the application form (C5) |
| `faculty` | string | Applicants only: faculty |
| `phone` | string | Applicants only: phone number on the account |

The three applicant fields fill the application form: full name, student ID and faculty are read-only there, e-mail and phone are editable (product owner answer Q1 in `FRONTEND.md`). Executive and interviewer objects do not have them.

## POST /api/auth/login

Who may call: anyone.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `email` | string | yes | not empty |
| `password` | string | yes | not empty |

Success: `200` with `token` (string) and `user` (the user object). The token stays valid after the mock restarts.

Errors:

- `400 VALIDATION_ERROR`: `email` or `password` missing or empty; `fields` names each one.
- `401 UNAUTHENTICATED`: no account with this e-mail and password.

Example — sign in:

```http
POST /api/auth/login
Content-Type: application/json

{"email": "studenta@clubflow.test", "password": "studenta-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "…", "user": {"id": "u-studenta", "name": "Nguyễn Hoài An", "email": "studenta@clubflow.test", "role": "applicant", "studentId": "24127301", "faculty": "Information Technology", "phone": "0901 234 501"}}
```

Example — missing password:

```http
POST /api/auth/login
Content-Type: application/json

{"email": "studenta@clubflow.test", "password": ""}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "…", "fields": {"password": "…"}}}
```

Example — wrong password:

```http
POST /api/auth/login
Content-Type: application/json

{"email": "studenta@clubflow.test", "password": "wrong"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "…"}}
```

## POST /api/auth/sign-up

Who may call: anyone. Creates an account with a password. The new account is always an `applicant`; a `role` in the body is ignored. Any valid e-mail address is accepted, and ClubFlow does not check that it belongs to the person.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `email` | string | yes | after trimming: at most 254 characters, `name@domain.tld` without spaces; stored in lower case |
| `password` | string | yes | at least 8 characters and at most 72 bytes in UTF-8; not trimmed |
| `name` | string | yes | 1–100 characters after trimming |
| `studentId` | string | yes | exactly 8 digits after trimming |
| `faculty` | string | yes | one of the faculties in `POST /api/auth/register` |
| `phone` | string | yes | as in `POST /api/auth/register` |

Success: `201` with `token` and `user`, as in `POST /api/auth/login`.

Errors:

- `400 VALIDATION_ERROR`: `fields` names each invalid field.
- `409 CONFLICT`: an account with this e-mail exists, whatever its letter case. Two requests at the same time create one account; the other gets `409`.

Example — new account:

```http
POST /api/auth/sign-up
Content-Type: application/json

{"name": "Lê Minh Khang", "email": "khang.le@example.com", "password": "winter-round-26", "studentId": "24127999", "faculty": "Information Technology", "phone": "0901 234 599"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"token": "…", "user": {"id": "…", "name": "Lê Minh Khang", "email": "khang.le@example.com", "role": "applicant", "studentId": "24127999", "faculty": "Information Technology", "phone": "0901 234 599"}}
```

Example — the e-mail is taken:

```http
POST /api/auth/sign-up
Content-Type: application/json

{"name": "Lê Minh Khang", "email": "Khang.Le@example.com", "password": "winter-round-26", "studentId": "24127999", "faculty": "Information Technology", "phone": "0901 234 599"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error": {"code": "CONFLICT", "message": "…"}}
```

Example — empty form:

```http
POST /api/auth/sign-up
Content-Type: application/json

{}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "…", "fields": {"email": "…", "password": "…", "name": "…", "studentId": "…", "faculty": "…", "phone": "…"}}}
```

## GET /api/auth/me

Who may call: any signed-in user. The front end calls it after a reload to check that the stored token still works.

Success: `200` with `user` (the user object of the token's owner).

Errors:

- `401 UNAUTHENTICATED`: no token or an unknown token.

Example — signed in as the Executive:

```http
GET /api/auth/me
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"user": {"id": "u-exec", "name": "Đặng Hải Yến", "email": "exec@clubflow.test", "role": "executive"}}
```

Example — no token:

```http
GET /api/auth/me
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "…"}}
```

## GET /api/auth/google

Who may call: anyone. Tells the front end whether Google sign-in is switched on.

Success: `200` with `clientId`: the OAuth client ID (string, public), or `null` when the server has no `GOOGLE_CLIENT_ID`. With `null` the Google button stays visible and says that Google is not connected yet. The mock always answers `null`.

Example — not configured:

```http
GET /api/auth/google
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"clientId": null}
```

## POST /api/auth/google

Who may call: anyone. Signs in with the ID token that Google Identity Services gives the browser.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `credential` | string | yes | not empty; the Google ID token |

The server accepts the token only when all of these hold: signed by Google (RS256, a current Google key), `aud` is our client ID, `iss` is `https://accounts.google.com` or `accounts.google.com`, not expired, `email_verified` is `true`, `hd` is present (the account belongs to an organisation), and `email` in lower case is a school student address, one of:

- `<8 digits>@student.hcmus.edu.vn`: the 8 digits are the student ID.
- `<letters><4 digits>@clc.fitus.edu.vn`, for example `nvan2410@clc.fitus.edu.vn`: the address does not show the student ID, so the student types it. Google confirms the e-mail, not that student ID.

Success, one of:

- `200` with `token` and `user`, as in `POST /api/auth/login`: an account with this e-mail exists. If that account came from `POST /api/auth/sign-up`, its e-mail was never proven: this first Google sign-in proves it and removes the password, so a stranger who signed up with the address loses access. From then on the owner signs in with Google.
- `200` with `registration` (`name`, `email`, `studentId`): no account yet. `studentId` is `null` when the address does not show it. Nothing is stored. The front end asks for the missing details and calls `POST /api/auth/register` with the same credential.

Errors:

- `400 VALIDATION_ERROR`: `credential` missing or empty.
- `401 UNAUTHENTICATED`: the token is not a valid Google token for this site, or Google sign-in is switched off.
- `403 FORBIDDEN`: a valid Google token, but not a school student account.
- `500 SERVER_ERROR`: Google's keys could not be read.

Example — missing credential:

```http
POST /api/auth/google
Content-Type: application/json

{}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "…", "fields": {"credential": "…"}}}
```

Example — not a Google token:

```http
POST /api/auth/google
Content-Type: application/json

{"credential": "not-a-token"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "…"}}
```

## POST /api/auth/register

Who may call: anyone with a valid Google credential of a school student account. The new account is always an `applicant`; a `role` or `email` in the body is ignored. It has no password.

Body:

| Field | Type | Required | Limits |
|---|---|---|---|
| `credential` | string | yes | same checks as `POST /api/auth/google` |
| `name` | string | yes | 1–100 characters after trimming |
| `studentId` | string | only when `registration.studentId` is `null` | exactly 8 digits after trimming; ignored when the e-mail shows the student ID |
| `faculty` | string | yes | one of: `Information Technology`, `Mathematics and Computer Science`, `Physics and Engineering Physics`, `Chemistry`, `Biology and Biotechnology`, `Environment`, `Geology`, `Materials Science and Technology`, `Electronics and Telecommunications`, `Interdisciplinary Science` |
| `phone` | string | yes | after trimming: 9–15 characters of digits, spaces and a leading `+`, with at least 9 digits |

Success: `201` with `token` and `user`, as in `POST /api/auth/login`.

Errors:

- `400 VALIDATION_ERROR`: `fields` names each invalid field. Checked before the credential, except `studentId`, which is checked after it.
- `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `500 SERVER_ERROR`: as in `POST /api/auth/google`.
- `409 CONFLICT`: an account with this e-mail exists. Two requests at the same time create one account; the other gets `409`.

Example — empty form:

```http
POST /api/auth/register
Content-Type: application/json

{}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION_ERROR", "message": "…", "fields": {"credential": "…", "name": "…", "faculty": "…", "phone": "…"}}}
```

Example — not a Google token:

```http
POST /api/auth/register
Content-Type: application/json

{"credential": "not-a-token", "name": "Nguyễn Văn A", "faculty": "Information Technology", "phone": "0901 234 567"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "…"}}
```

## Changes

- 2026-12-29: `POST /api/auth/sign-up`, so a student can create an account without Google; `POST /api/auth/google` removes the password of such an account on its first Google sign-in.
- 2026-12-29: `GET` and `POST /api/auth/google` and `POST /api/auth/register`, so students can create an account with their school e-mail (`student.hcmus.edu.vn` or `clc.fitus.edu.vn`). The existing endpoints are unchanged.
- 2026-11-18: first version.
- 2026-11-21: the user object of an applicant also has `studentId`, `faculty` and `phone`, so the application form (C5) can fill in the account's details (review of PR #26, D1).
