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

### `POST /auth/forgot-password` -> 202
Request: `{ "email": "valid email" }`. Returns the same status regardless of whether an enabled account exists. When it does, a one-time reset link is emailed; only a SHA-256 hash of the token is stored.

### `POST /auth/reset-password` -> 204
Request: `{ "token": "token from reset link", "newPassword": "8-72 chars, >=1 letter and >=1 number" }`. Tokens expire after `PASSWORD_RESET_EXPIRATION_MINUTES` (default 30), are single-use, and invalidate existing access tokens when the password changes.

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
Response: `{ fullName, currency, generatedAt, totalDocuments, pendingTasks, upcomingReminders, monthlyExpenses, currentBudget, spendingByCategory, recentExpenses, spendingTrend, subscriptionStats, upcomingSubscriptions }`
All totals and lists are scoped to the authenticated user. `totalDocuments` is the user's document count; `pendingTasks` is the non-overdue TODO count; `upcomingReminders` counts pending reminders at or after the current instant; `monthlyExpenses` is the current profile-timezone month's total. The response also includes the current monthly budget, expense breakdown and trend, subscription statistics, and upcoming renewals. A budget's `amount` is `null` when no budget is set; list fields are empty arrays when there is no data.

## Tasks (token required)
Task object: `{ id, title, description, status, priority, dueDate, overdue, createdAt, updatedAt }`. `overdue` is derived dynamically in the authenticated user's configured timezone: due date is before that user's current local date, and status is not `COMPLETED`. It is not stored as a task status and never changes the task's status.
The authenticated user is inferred from the token. Task requests never accept a `userId`.

| Endpoint | Body / query | Success | Errors |
|---|---|---|---|
| `POST /tasks` | `{ title (required, max 150), description (optional, max 5000), priority (LOW/MEDIUM/HIGH), dueDate (optional, ISO date) }` | 201 task | 400 validation |
| `GET /tasks` | Optional `status` (TODO/IN_PROGRESS/COMPLETED), `overdue=true`, `priority` (LOW/MEDIUM/HIGH), `search` (title substring, max 150) | 200 task array | 400 invalid filter |
| `GET /tasks/{id}` | - | 200 task | 404 not found |
| `PUT /tasks/{id}` | Same fields as create | 200 updated task | 400 validation · 404 not found |
| `DELETE /tasks/{id}` | - | 204 | 404 not found |
| `PATCH /tasks/{id}/status` | `{ "status": "TODO" \| "IN_PROGRESS" \| "COMPLETED" }` | 200 updated task | 400 validation · 404 not found |
| `GET /tasks/stats` | - | 200 `{ total, todo, inProgress, completed, overdue }` | - |

Requests for another user's task return 404, without disclosing whether that task exists.
The `overdue=true` filter includes only past-due, non-completed tasks and cannot be combined with `status`. Normal `status=TODO` and `status=IN_PROGRESS` filters exclude overdue tasks; `status=COMPLETED` includes completed tasks regardless of due date. Overdue tasks retain their stored status, and are counted in the `overdue` statistic instead of `todo` or `inProgress`, so `total = todo + inProgress + completed + overdue`. Updating a due date recalculates overdue on the next response; completed tasks are never overdue.

## Reminders (token required)
Reminder object: `{ id, title, description, reminderDateTime, status, priority, overdue, createdAt, updatedAt }`. Status values are `PENDING`, `COMPLETED`, and `DISMISSED`; priority values are `LOW`, `MEDIUM`, and `HIGH`. `reminderDateTime` is a local date-time interpreted and returned in the authenticated user's saved profile timezone. The database stores it as a UTC instant. A nonexistent local time during a daylight-saving transition is rejected.

| Endpoint | Body / query | Success |
|---|---|---|
| `POST /reminders` | `{ title (required, max 150), description (optional, max 5000), reminderDateTime (required, local ISO date-time), priority }` | 201 reminder |
| `GET /reminders` | Optional `status` and title `search` | 200 reminder array |
| `GET /reminders/{id}` | - | 200 reminder |
| `PUT /reminders/{id}` | Same fields as create | 200 updated reminder |
| `DELETE /reminders/{id}` | - | 204 |
| `PATCH /reminders/{id}/complete` | - | 200 completed reminder |
| `PATCH /reminders/{id}/dismiss` | - | 200 dismissed reminder |
| `GET /reminders/upcoming` | - | 200 pending reminders at or after now |
| `GET /reminders/overdue` | - | 200 pending reminders before now |
| `GET /reminders/stats` | - | 200 `{ total, pending, upcoming, overdue, completed, dismissed }` |

Reminder ownership always comes from the JWT. `pending` includes both upcoming and overdue; `total = pending + completed + dismissed`.

## Notifications (token required)
Only the backend scheduler creates due-reminder notifications. A unique database key per reminder and an atomic upsert make processing safe across scheduler runs and concurrent application instances. The scheduler compares against the backend UTC clock; completed and dismissed reminders are not triggered.

| Endpoint | Query | Success |
|---|---|---|
| `GET /notifications` | Optional `unreadOnly=true` | 200 notification array |
| `GET /notifications/unread-count` | - | 200 `{ count }` |
| `PATCH /notifications/{id}/read` | - | 200 updated notification |
| `PATCH /notifications/read-all` | - | 204 |

## Calendar (token required)
`GET /calendar/events?start=YYYY-MM-DD&end=YYYY-MM-DD` returns reminder and task due-date events for the inclusive local-date range in the user's configured timezone. Ranges must be ordered and no longer than 366 days. Event `type` is `REMINDER` or `TASK`; event dates are local calendar dates.
