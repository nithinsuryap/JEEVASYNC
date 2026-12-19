# JEEVASYNC

**Intelligent Digital Life Management and Automation Platform**
*Your Life. Perfectly Connected.*

JEEVASYNC is a personal life-management platform. Users upload documents, the system extracts key
data (due dates, expiry dates, amounts), and turns it into tasks, reminders, and insights.

`UPLOAD -> EXTRACT -> ORGANIZE -> CREATE ACTIONS -> REMIND -> TRACK`

> **Status:** Phases 0-8 are implemented, including authentication, the Document Vault and OCR, tasks, reminders, calendar, expenses, budgets, and subscriptions. See [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) for verification details.

## Tech stack (all free / open source)

| Layer | Technology |
|-------|-----------|
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Zod, Recharts, Lucide |
| Backend | Java + Spring Boot (version to be confirmed in Phase 1), Spring Security, JWT, Spring Data JPA, Maven |
| Database | MySQL 8+, Flyway migrations |
| Documents | Apache PDFBox, Apache Tika, Tesseract OCR |
| Testing | JUnit 5, Mockito, Spring Boot Test, React Testing Library |
| DevOps | Git, GitHub Actions, Docker, Docker Compose, Swagger/OpenAPI |

## Documentation

- [Project status](docs/PROJECT_STATUS.md) · [Next steps](docs/NEXT_STEPS.md) · [Development log](docs/DEVELOPMENT_LOG.md)
- [Architecture](docs/ARCHITECTURE.md) · [Architecture decisions](docs/ARCHITECTURE_DECISIONS.md)
- [Database design + ER diagram](docs/DATABASE.md)
- [API plan](docs/API_PLAN.md)
- [MVP vs advanced scope](docs/MVP_SCOPE.md)
- [Setup guide](docs/SETUP_GUIDE.md) · [Known issues](docs/KNOWN_ISSUES.md)
- [Render and Vercel deployment guide](deployment/DEPLOYMENT.md)

## Repository layout

```
JEEVASYNC/
  frontend/     React + Vite app
  backend/      Spring Boot app
  database/     Migration notes, seed scripts (Flyway migrations live in backend resources)
  docs/         Project documentation
  deployment/   Dockerfiles, compose, deployment notes
  scripts/      Helper scripts
  .github/workflows/   CI pipelines
```

## License

Not selected yet (to be chosen before publishing).
