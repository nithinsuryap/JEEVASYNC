# Next Steps

## Exact next task
**Start PHASE 1 — Development environment**, after the user confirms Phase 0.

## Before Phase 1 begins, I need from the user
1. Output of `java -version` and `mvn -version` (PowerShell).
2. Output of `node -v` and `npm -v`.
3. Output of `mysql --version` (or confirmation MySQL Server + Workbench are installed).
4. Output of `git --version`.
5. Confirmation of the GitHub repository name/URL once created (see SETUP_GUIDE.md).
6. Decision on Java version (ADR-008): keep Java 24 or use an LTS (21/25).

## Phase 1 checklist
- Generate Spring Boot project (Maven; Web, Security, Data JPA, Validation, MySQL driver, Flyway, Actuator).
- Create MySQL database + least-privilege app user.
- Wire environment variables; backend connects to MySQL.
- Health endpoint `GET /api/v1/health` returns OK.
- Scaffold React + Vite + Tailwind; show a page that calls the health endpoint.
- Verify both start independently, then together.
- Update status docs; suggest commit `chore: scaffold backend and frontend`.

## Restart commands
None yet (no code).
