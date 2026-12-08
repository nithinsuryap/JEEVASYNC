# Known Issues and Open Risks

| # | Item | Status |
|---|---|---|
| 1 | Java 24 is non-LTS and past its support window; choose JDK in Phase 1 (ADR-008) | Open decision |
| 2 | Spring Boot 4.0 free support reportedly ends 31 Dec 2026; start on latest 4.x | Plan set |
| 3 | JWT stored in browser storage (see ADR-003); add CSP in Phase 9 | Accepted |
| 4 | No token revocation/refresh in MVP; logout is client-side | Accepted for MVP |
| 5 | OCR needs the Tesseract binary installed locally and in Docker image; must degrade gracefully | Phase 5 |
| 6 | Free hosting limits (sleep, storage, DB size) not yet verified | Verify in Phase 10 |
| 7 | No LICENSE chosen yet | Before publishing |
| 8 | Login rate limiting is in-memory per email: resets on restart, single instance only, and an attacker can temporarily lock a known email | Accepted for MVP; revisit in Phase 9 |
| 9 | Password change does not invalidate already-issued tokens (they expire in 60 min) | Accepted for MVP |
| 10 | Forgot-password / reset flow not implemented yet; UI says "coming soon" | Pending |
| 11 | Backend integration tests (MySQL) and controller tests not yet written; Phase 2 has service-level unit tests only | Add with Testcontainers/H2 decision in Phase 9 |
