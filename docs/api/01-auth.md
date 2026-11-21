# Auth

Sign-in for the three roles with the demo accounts in `FRONTEND.md`. There is no registration or password recovery (brief, *Not Building*).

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

## Changes

- 2026-11-18: first version.
- 2026-11-21: the user object of an applicant also has `studentId`, `faculty` and `phone`, so the application form (C5) can fill in the account's details (review of PR #26, D1).
