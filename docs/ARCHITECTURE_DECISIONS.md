# Architecture Decisions

Format: decision · status · reasoning. New decisions are appended; old ones are marked superseded, not deleted.

## ADR-001 Modular monolith — ACCEPTED
One Spring Boot app with clear module packages. Microservices add deployment and debugging cost with no benefit at this scale.

## ADR-002 MySQL + Flyway — ACCEPTED
Required by project rules. Schema changes only via versioned migrations; JPA `ddl-auto` set to `validate`, never `update`.

## ADR-003 Stateless JWT auth — ACCEPTED
Short-lived access token (default 60 min). Logout is client-side token removal in the MVP. A refresh-token / revocation design is a later hardening item (see KNOWN_ISSUES).
**Decided in Phase 2:** tokens are HS256 JWTs created and verified with Spring Security's built-in Nimbus support (no extra JWT library); the token contains only the user id (subject) and expiry. The browser keeps the token in `localStorage` when "Remember me" is ticked, otherwise `sessionStorage`. Trade-off: browser storage can be read by injected scripts (XSS), so we keep tokens short-lived (60 min), avoid rendering untrusted HTML, and add a strict Content-Security-Policy in the security phase. An httpOnly cookie would resist XSS but needs CSRF protection; revisit if the threat model changes.

## ADR-004 Reminders as rule + occurrence — ACCEPTED
See ARCHITECTURE.md section 6. Gives de-duplication, snooze and history.

## ADR-005 Rule-based extraction first — ACCEPTED
Regex/keyword extractors with confidence scores. No external AI. Every extracted field requires user confirmation before it creates anything important.

## ADR-006 Private file storage on local disk — ACCEPTED
Directory configured via `FILE_STORAGE_PATH`, outside the frontend and not served statically. UUID file names. Docker volume in containers.

## ADR-007 JavaScript (not TypeScript) for the frontend — ACCEPTED
Follows the project brief. Revisit only if there is a clear benefit.

## ADR-008 Java and Spring Boot versions — **PROPOSED, needs your decision in Phase 1**
Verified on 6 Dec 2026 against Spring's documentation:

- Spring Boot 4.x supports Java 17 up to Java 27, so **Java 24 works** with current Boot 4.x.
- Spring Boot 3.5 reached end of OSS support on 30 June 2026. **Do not start a new project on 3.5.**
- Spring Boot 4.0's free support is reported to end 31 Dec 2026, so start on the **newest 4.x line (4.2.x at time of writing)** and confirm on start.spring.io in Phase 1.
- **Java 24 is a non-LTS release and already past its support window.** For a long-lived project, **Java 25 LTS** (or Java 21 LTS) is the safer choice, and both work with Boot 4.x. The brief says to explain before changing the Java version, so: please tell me in Phase 1 which JDK you actually have installed, and I will recommend based on that. Default if you have no preference: use the JDK you have, provided it is 21 or newer.
- Boot 4 reorganized starters/modules (for example Flyway and Jackson changes versus 3.x). Any older tutorial may not match; I will verify each dependency against the 4.x docs when adding it.

## ADR-009 Free-only tooling — ACCEPTED
No paid APIs or hosting. Tesseract, PDFBox, Tika, MySQL Community, Docker Desktop (personal use) are free. Note: Docker Desktop is free for personal use and small businesses; Docker Engine itself is open source.
