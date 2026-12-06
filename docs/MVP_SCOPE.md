# JEEVASYNC — MVP vs Advanced Scope

## MVP (must be fully working and tested)

| Area | MVP scope |
|---|---|
| Auth & profile | Register, login, logout, JWT, BCrypt, edit profile, change password, delete account |
| Dashboard | Real counts, deadlines, recent documents, task overview, monthly expense total, attention score |
| Document vault | Upload PDF/JPG/PNG, list, search, category filter, tags, details, download, delete — secure storage |
| Document intelligence | PDF text extraction + rule-based field extraction + user review/confirm + create reminder/task from result |
| Tasks | Full CRUD, priority, due date, category, filter/search, overdue detection, completion stats |
| Reminders | CRUD, date/time, advance reminder, daily/weekly/monthly recurrence, snooze, in-app notifications, scheduler |
| Subscriptions | CRUD, billing cycle, next renewal, monthly/yearly totals, renewal reminders |
| Expenses | CRUD, categories, monthly summary, category chart |
| Timeline | Chronological merged view with category/date filters |
| Assistant | Rule-based intents (about 8) answered from the user's own data |
| UI | Landing, login, register, app shell, light/dark theme, responsive, toasts, skeletons, empty states |
| Quality | Unit + integration tests, user-isolation tests, Docker Compose, CI, README |

## Advanced (after MVP is green)

- OCR with Tesseract for images and scanned PDFs (**practical but optional**: needs the Tesseract binary + language data installed; the app must work without it and say clearly when OCR is unavailable)
- Deadline conflict detection with suggestions
- Forgot-password flow polish (dev token printed to log; real email only if a free SMTP is configured)
- Rate limiting on auth endpoints
- Activity log viewer
- Export data (CSV/JSON)
- Optional local LLM (e.g. Ollama) behind a feature flag for the assistant
- WebSocket live notifications (polling is the MVP approach)
- Free-tier cloud deployment (verified at that time)

## Explicitly out of scope

Real payments · bank integrations · email/SMS/WhatsApp/push delivery (unless configured and tested) · any paid API · sending user data to external AI services.
