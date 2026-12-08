# Project Status

**Last updated:** 2026-12-07

## Current phase
**PHASE 2 — Authentication: CODE WRITTEN, NOT YET VERIFIED on the developer's machine.**
Do not mark complete until the checks in NEXT_STEPS.md pass.

## Completed phases
- Phase 0: planning and docs
- Phase 1: environment, health check (verified)

## Pending phases
3 Dashboard · 4 Document Vault · 5 Document Intelligence · 6 Tasks & Reminders · 7 Subscriptions & Expenses · 8 Timeline & Intelligence · 9 Security & Quality · 10 DevOps · 11 Final presentation

## Implemented (written, awaiting verification)
- Flyway V1: `users`, `user_profiles` (FK cascade delete)
- Register, login (BCrypt, JWT HS256 via Nimbus, generic credential error, per-email rate limit)
- `GET/PUT /users/me`, change password, delete account (password confirmed)
- Global JSON error handler; stateless security; CORS allow-list
- Frontend: design tokens (light/dark), Button/Input/PasswordInput/PasswordStrength/Alert/Logo, split-screen Login + Register, AuthContext, protected/public routes, Axios JWT + 401 handling, temporary signed-in page
- Tests written: backend (JwtService 3, AuthService 6, UserService 8 + Health 2); frontend (validation, LoginPage)

## Not implemented yet
Forgot/reset password · profile/settings/change-password UI · landing page · app shell (sidebar/topbar) · dark-mode toggle

## Build / test status
Phase 1 verified. Phase 2: UNVERIFIED (authoring environment cannot run Maven/npm).

## Database migration status
V1 pending first run on developer's machine.

## Run commands (PowerShell, from project root)
```
cd backend ; mvn test ; mvn spring-boot:run     # terminal 1
cd frontend ; npm run dev                       # terminal 2
```
App http://localhost:5173 · Health http://localhost:8080/api/v1/health

## Required environment variables (names only)
DB_HOST, DB_PORT, DB_NAME, DB_USERNAME, DB_PASSWORD, JWT_SECRET (>=32 chars, not CHANGE_ME), JWT_EXPIRATION_MINUTES, CORS_ALLOWED_ORIGINS, VITE_API_BASE_URL
