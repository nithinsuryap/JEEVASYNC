# JEEVASYNC — System Architecture

## 1. Big picture

```mermaid
flowchart LR
    U[User Browser] -->|HTTPS / JSON + JWT| FE[React + Vite SPA]
    FE -->|REST /api/v1 via Axios| BE[Spring Boot Backend - modular monolith]
    BE -->|JPA / Hibernate| DB[(MySQL 8)]
    BE -->|read/write| FS[(Private file storage - outside web root)]
    BE --> DI[Document Intelligence: PDFBox, Tika, Tesseract]
    BE --> SCH[Spring Scheduler: reminders, renewals, expiry]
    SCH --> DB
```

Three tiers plus two internal helpers:

1. **Frontend (React SPA)** — only renders UI and calls REST APIs. It never decides who owns data.
2. **Backend (Spring Boot)** — all business rules, security, validation, scheduling.
3. **Database (MySQL)** — the single source of truth for structured data.
4. **Private file storage** — uploaded documents live on disk (or a Docker volume) *outside* anything the web server serves. Files are only reachable through an authenticated, ownership-checked download endpoint.
5. **Scheduler** — background jobs inside the backend that create due reminder notifications.

## 2. Request lifecycle (example: download a document)

1. Browser calls `GET /api/v1/documents/42/download` with `Authorization: Bearer <JWT>`.
2. `JwtAuthenticationFilter` validates signature + expiry, puts the user in the `SecurityContext`.
3. `DocumentController` delegates to `DocumentService` (no logic in controller).
4. Service loads the document **by id AND authenticated user id**. Not found / not yours -> 404.
5. Service resolves the stored file name inside the storage root (path-traversal check) and streams it.
6. The response never contains the physical server path.

## 3. Backend structure (modular monolith)

```
com.jeevasync
  config/         CORS, OpenAPI, scheduling, async, properties binding
  security/       JWT service, filter, SecurityConfig, current-user helper
  auth/           register, login
  user/           profile, password change, account deletion
  dashboard/      aggregated summary
  document/       upload, storage, download, tags, categories
  extraction/     text extraction (PDFBox/Tika/OCR) + rule-based field extractors
  task/
  reminder/       rules, occurrences, scheduler job
  subscription/
  expense/
  timeline/       aggregates tasks, reminders, renewals, expiries, life events
  notification/   in-app notifications
  analytics/      attention score, conflict detection, expense analytics
  assistant/      rule-based intent detection -> safe repository queries
  common/         base entities, pagination, utilities
  exception/      global exception handler, error DTOs
```

Per module: `Controller -> Service -> Repository -> Entity`, with request/response **DTOs** (entities are never returned). Modules talk through services, not by reaching into each other's repositories, to avoid circular dependencies.

## 4. Key design rules

- **Ownership:** every table that holds user data has `user_id`. Every query includes the authenticated user id taken from the security context — never from the request body or URL.
- **Time:** all timestamps stored in **UTC**. Each user has a timezone in `user_profiles`; "due date" fields that mean a calendar day are `DATE`, not timestamps.
- **Money:** `DECIMAL(12,2)` plus a currency code (default `INR`). Never floating point.
- **Pagination:** all list endpoints return pages (`page`, `size`, `sort`).
- **Errors:** one global handler returns a consistent JSON shape; no stack traces or file paths.
- **IDs in URLs:** numeric ids are safe *because* every lookup is scoped to the current user.

## 5. Document Intelligence pipeline

```mermaid
flowchart TD
    A[Upload] --> B[Validate: size, extension, Tika-detected MIME]
    B --> C[Store with random UUID file name in private dir]
    C --> D{PDF or image?}
    D -->|PDF with text layer| E[PDFBox text extraction]
    D -->|Image or scanned PDF| F[Tesseract OCR]
    E --> G[Rule-based extractors: dates, amounts, invoice no., names, warranty]
    F --> G
    G --> H[extracted_data rows with confidence + status=PENDING_REVIEW]
    H --> I[User reviews / corrects in UI]
    I --> J[status=CONFIRMED]
    J --> K[User chooses: create reminder / task]
```

Nothing important (reminders, payment info) is created automatically; the user must confirm first. Confidence is derived from rule strength (e.g. a date next to the words "Due Date" scores higher than a bare date).

## 6. Reminder engine

- `reminders` stores the **rule** (title, first due time, recurrence, advance offsets).
- `reminder_occurrences` stores each concrete firing (`scheduled_for`, `status`).
- A scheduled job (every minute) finds occurrences with `scheduled_for <= now` and status `PENDING`, creates a notification, and marks them `FIRED` in **one transaction**.
- `UNIQUE(reminder_id, scheduled_for)` makes duplicate occurrences impossible, even if the job runs twice.
- Recurring reminders generate the next occurrence after one fires.
- Only **in-app** notifications are real in v1. Email/SMS/push are not offered until configured.

## 7. Frontend structure (planned)

```
frontend/src
  api/            axios instance + per-module API functions (centralized)
  components/ui/  Button, Input, Card, Modal, Badge, Table, Toast, ...
  components/layout/  Sidebar, Header, AppLayout, PublicLayout
  features/       auth, dashboard, documents, tasks, reminders, ...
  hooks/ context/ routes/ lib/ styles/
```

- Axios interceptor attaches the JWT and redirects to login on `401`.
- Protected routes guard authenticated pages (UX only — the backend enforces real security).
- Design tokens via Tailwind theme + CSS variables, enabling light/dark themes.

## 8. Security summary

BCrypt hashing · short-lived JWT · stateless sessions · method + query level ownership checks · Bean Validation on every DTO · upload validation (size, extension, magic bytes via Tika) · UUID file names · path-traversal guard · CORS allow-list · rate limiting on auth endpoints · logs never contain passwords/tokens · secrets only from environment variables.

## 9. Deployment topology (local, Docker Compose)

```mermaid
flowchart LR
    B[Browser] --> N[frontend container - static build via nginx]
    N --> S[backend container - Spring Boot]
    S --> M[(mysql container)]
    S --> V[(volume: uploads)]
```
