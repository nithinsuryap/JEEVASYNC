# Development Log

Newest entries at the top.

## 2026-12-08 — Phase 3 (written, unverified): app shell, dashboard, profile, settings
- Phase 2 confirmed verified and pushed (`c19327e`).
- Backend: dashboard summary endpoint; unbuilt-module counts are `null` (no fake data).
- Frontend: ThemeProvider (+ pre-paint script), ToastProvider, UI kit additions, AppLayout/Sidebar/Topbar, Dashboard, Profile, Settings, ComingSoon pages; `updateUser` added to AuthProvider; removed unused `App.css`.
- Theme is stored locally and saved to the profile via `PUT /users/me`.
- Needs: user to run tests and manual checks (NEXT_STEPS.md).

## 2026-12-07 — Phase 2 (written, unverified): authentication
- Pushed Phase 0-1 to GitHub (account nithinsuryap).
- Chose Spring Security's Nimbus JWT support over a separate JWT library (avoids Jackson 2/3 mix in Boot 4).
- Backend: V1 migration, entities, AuthService/UserService, JwtService, LoginAttemptService, global error handler, tests (Mockito, no DB).
- Frontend: Tailwind design tokens, UI components, Login/Register pages, AuthProvider, route guards, Axios interceptors, Vitest tests.
- Needs: user to run `mvn test`, start app, test flows (see NEXT_STEPS.md).

## 2026-12-06 — Phase 1 COMPLETE
- Verified on developer machine: `mvn test` (2 tests) passes; backend starts, connects to MySQL 8.0.44, Flyway creates history table; health endpoint reports UP; React page shows Backend UP and MySQL UP.
- Frontend: Vite + React (JavaScript), Tailwind via `@tailwindcss/vite`, `envDir: '..'` so the single root `.env` is shared, central Axios client in `src/api/client.js`.
- Issues met and fixed: zip extracted to wrong folder; `.env` missing placeholders unresolved; app-user password mismatch; extra npm packages not installed.

## 2026-12-06 — Phase 1 (earlier): backend scaffold
- Chose Spring Boot 4.1.2 (confirmed release) with Java 24, Maven. Boot 4 starter names used (spring-boot-starter-webmvc, spring-boot-starter-flyway).
- Added pom.xml, application.yml (reads .env, ddl-auto=validate), HealthController/HealthService (`GET /api/v1/health`), SecurityConfig (stateless, CORS allow-list, only health public), HealthServiceTest (JUnit5 + Mockito).
- NOT yet built or run: the authoring workspace has no Maven repository access, so `mvn test` must be run on the user's machine. Status: UNVERIFIED.

## 2026-12-06 — Phase 0
- Read master project instruction and premium UI/UX prompt.
- Created repository skeleton: frontend, backend, database, docs, deployment, scripts, .github/workflows.
- Wrote README, .gitignore, .env.example (placeholders only).
- Wrote ARCHITECTURE, DATABASE (ER diagram), API_PLAN, MVP_SCOPE, ARCHITECTURE_DECISIONS, PROJECT_STATUS, NEXT_STEPS, KNOWN_ISSUES, SETUP_GUIDE.
- Verified Spring Boot / Java compatibility against Spring docs (see ADR-008). Finding: Spring Boot 3.5 is out of OSS support (30 Jun 2026); Boot 4.x supports Java 17–27.
- No code written, no builds or tests run (none exist yet).
