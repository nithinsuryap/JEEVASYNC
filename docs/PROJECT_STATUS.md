
# Project Status

**Last updated:** 2026-12-10

## Current phase
**PHASE 4 — Document Vault: IMPLEMENTED AND MANUALLY VERIFIED.**
Final documentation and Git commit are pending.

## Completed phases
- Phase 0: Planning and repository structure.
- Phase 1: Backend foundation and health check.
- Phase 2: JWT authentication, registration, login, profile and account security.
- Phase 3: Dashboard, application layout, profile, settings and theme.
- Phase 4: Private Document Vault — upload, list, download and delete.

## Phase 4 implementation
- Backend document module with entity, repository, service and controller.
- Flyway migration: `V2__documents.sql`.
- Local private file storage using configurable storage location.
- File validation: PDF, JPEG and PNG.
- Maximum upload size: 10 MB.
- UUID-based storage keys.
- User-specific document access using authenticated JWT identity.
- REST endpoints:
  - `POST /api/v1/documents`
  - `GET /api/v1/documents`
  - `GET /api/v1/documents/{id}/download`
  - `DELETE /api/v1/documents/{id}`
- Frontend Document Vault page with upload, search, refresh, list, download and delete.
- Documents are not served from a public static directory.

## Verification status
- Backend: `mvn clean test` — 20 tests passed.
- Frontend: `npm run build` — successful.
- Frontend lint: reported completed by developer.
- Manual Document Vault upload, listing, download, refresh and delete flows: confirmed working.
- `git diff --check`: no whitespace errors. LF/CRLF warnings are harmless.

## Pending phases
- Phase 5: Document Intelligence and extraction.
- Phase 6: Tasks.
- Phase 7: Reminders and Calendar.
- Phase 8: Expenses and Subscriptions.
- Phase 9: Assistant and Timeline.
- Phase 10: Security, quality and performance.
- Phase 11: Deployment.
- Phase 12: End-to-end testing, documentation and demo.

## Known limitations
- Local storage is intended for development. Persistent cloud storage is required for suitable production deployment.
- OCR and automatic document extraction are not implemented.
- Malware scanning is not implemented.
- Document categories and advanced metadata are future enhancements.

## Run commands (PowerShell)

Backend:
```powershell
cd backend
mvn clean test
mvn spring-boot:run
```

Frontend (separate terminal):
```powershell
cd frontend
npm install
npm run dev
```

Application: http://localhost:5173
Backend health: http://localhost:8080/api/v1/health

## Environment variables
DB_HOST, DB_PORT, DB_NAME, DB_USERNAME, DB_PASSWORD, JWT_SECRET, JWT_EXPIRATION_MINUTES, CORS_ALLOWED_ORIGINS, VITE_API_BASE_URL, APP_STORAGE_LOCATION.
