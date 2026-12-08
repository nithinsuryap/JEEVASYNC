# Project Status

**Last updated:** 2026-12-08

## Current phase
**PHASE 3 — App layout, dashboard, profile, settings: CODE WRITTEN, NOT YET VERIFIED on the developer's machine.**
Do not mark complete until the checks in NEXT_STEPS.md pass.

## Completed phases
- Phase 0: planning and docs
- Phase 1: environment, health check (verified)
- Phase 2: JWT authentication (verified: 19 backend + 12 frontend tests, register/login worked, pushed to GitHub as `c19327e`)

## Pending phases
4 Document Vault · 5 Document Intelligence · 6 Tasks & Reminders · 7 Subscriptions & Expenses · 8 Timeline & Intelligence · 9 Security & Quality · 10 DevOps · 11 Final presentation

## Implemented in Phase 3 (written, awaiting verification)
- Backend: `GET /api/v1/dashboard/summary` (user from JWT; module counts are `null` until those modules exist) + `DashboardServiceTest`
- Theme: light/dark with persistence (localStorage + saved to profile), no flash on load
- Toasts, UI kit (Card, Skeleton, Badge, StatCard, PageHeader, EmptyState, Select, Dropdown, ConfirmDialog)
- App shell: collapsible sidebar, mobile drawer, top bar (theme toggle, notifications link, account menu), skip link
- Dashboard: greeting, 4 stat cards with loading/error/not-available states, disabled quick actions, build progress
- Profile page (edit name, phone, timezone, currency); Settings page (theme, change password, delete account)
- "Not built yet" pages for Documents, Tasks, Reminders, Subscriptions, Expenses, Timeline, Assistant, Notifications
- Tests written: `DashboardServiceTest` (1); frontend `format.test.js`, `DashboardPage.test.jsx`

## Not implemented yet
Forgot/reset password · landing page · global search (input shown disabled) · charts/attention score/deadlines (need module data)

## Build / test status
Phase 3: UNVERIFIED (authoring environment cannot run Maven/npm). Expected: backend 20 tests, frontend 18+ tests.

## Run commands (PowerShell, from project root)
```
cd backend ; mvn test ; mvn spring-boot:run     # terminal 1
cd frontend ; npm test ; npm run dev            # terminal 2
```
App http://localhost:5173 · Health http://localhost:8080/api/v1/health

## Required environment variables (names only)
DB_HOST, DB_PORT, DB_NAME, DB_USERNAME, DB_PASSWORD, JWT_SECRET (>=32 chars, not CHANGE_ME), JWT_EXPIRATION_MINUTES, CORS_ALLOWED_ORIGINS, VITE_API_BASE_URL
