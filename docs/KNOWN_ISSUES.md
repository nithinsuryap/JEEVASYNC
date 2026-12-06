# Known Issues and Open Risks

| # | Item | Status |
|---|---|---|
| 1 | Java 24 is non-LTS and past its support window; choose JDK in Phase 1 (ADR-008) | Open decision |
| 2 | Spring Boot 4.0 free support reportedly ends 31 Dec 2026; start on latest 4.x | Plan set |
| 3 | JWT token storage approach (localStorage vs httpOnly cookie) undecided | Decide in Phase 2 |
| 4 | No token revocation/refresh in MVP; logout is client-side | Accepted for MVP |
| 5 | OCR needs the Tesseract binary installed locally and in Docker image; must degrade gracefully | Phase 5 |
| 6 | Free hosting limits (sleep, storage, DB size) not yet verified | Verify in Phase 10 |
| 7 | No LICENSE chosen yet | Before publishing |
