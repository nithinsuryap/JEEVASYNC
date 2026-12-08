# JEEVASYNC API Reference (implemented endpoints)

Base path `/api/v1`. JSON. Protected endpoints need `Authorization: Bearer <token>`.
The user is always taken from the token, never from the request.

Error body (all endpoints):
```json
{ "timestamp": "...", "status": 400, "error": "VALIDATION_FAILED", "message": "...", "path": "/api/v1/...", "fieldErrors": [{ "field": "email", "message": "..." }] }
```

## Health
| | |
|---|---|
| `GET /health` | Public. `{ service, timestamp, database, status }`. |

## Authentication (public)
### `POST /auth/register` -> 201
Request: `{ "fullName": "string 2-100", "email": "valid email, max 254", "password": "8-72 chars, >=1 letter and >=1 number" }`
Response: user object (below). Email is trimmed and lower-cased.
Errors: 400 validation · 409 `EMAIL_ALREADY_REGISTERED`.

### `POST /auth/login` -> 200
Request: `{ "email": "...", "password": "..." }`
Response: `{ "accessToken": "...", "tokenType": "Bearer", "expiresInSeconds": 3600, "user": { ... } }`
Errors: 400 validation · 401 `INVALID_CREDENTIALS` (same message for unknown email and wrong password) · 429 `TOO_MANY_ATTEMPTS` (5 failures per email within 15 minutes).

## Current user (token required; 401 without a valid token)
User object: `{ id, email, fullName, phone, timezone, currency, theme, createdAt }` (never the password hash).

| Endpoint | Body | Success | Errors |
|---|---|---|---|
| `GET /users/me` | - | 200 user | 401 |
| `PUT /users/me` | `{ fullName (2-100), phone (optional, digits/space/+()-), timezone (valid IANA id), currency (3 capitals), theme ("light"/"dark") }` | 200 user | 400 |
| `PUT /users/me/password` | `{ currentPassword, newPassword (same rules as register) }` | 204 | 400 `CURRENT_PASSWORD_INCORRECT`, `PASSWORD_UNCHANGED` |
| `DELETE /users/me` | `{ password }` | 204, account and profile removed | 400 `PASSWORD_INCORRECT` |

## Dashboard (token required)
### `GET /dashboard/summary` -> 200
Response: `{ fullName, currency, generatedAt, totalDocuments, pendingTasks, upcomingReminders, monthlyExpenses }`
Counts are `null` until the module that owns them is built (documents Phase 4, tasks/reminders Phase 6, expenses Phase 7). `null` means "not available yet", never zero.

Not yet implemented: forgot/reset password (later phase).
