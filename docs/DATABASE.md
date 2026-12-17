# JEEVASYNC — Database Design (MySQL 8, managed by Flyway)

Conventions: `BIGINT` auto-increment primary keys · `created_at` / `updated_at` (UTC) on every table · `ON DELETE CASCADE` from `users` so account deletion removes all personal data · InnoDB, `utf8mb4`.

## ER diagram

```mermaid
erDiagram
    users ||--|| user_profiles : has
    users ||--o{ documents : owns
    users ||--o{ tasks : owns
    users ||--o{ reminders : owns
    users ||--o{ subscriptions : owns
    users ||--o{ expenses : owns
    users ||--o{ monthly_budgets : owns
    users ||--o{ life_events : owns
    users ||--o{ notifications : receives
    users ||--o{ activity_logs : generates
    document_categories ||--o{ documents : classifies
    documents ||--o{ document_tags : tagged
    documents ||--o{ extracted_data : yields
    reminders ||--o{ reminder_occurrences : fires
    documents o|--o{ reminders : source
    documents o|--o{ tasks : source
    subscriptions o|--o{ reminders : renewal
    tasks o|--o{ reminders : for
    reminder_occurrences o|--o{ notifications : creates

    users {
        bigint id PK
        varchar email UK
        varchar password_hash
        boolean enabled
        timestamp created_at
        timestamp updated_at
    }
    user_profiles {
        bigint id PK
        bigint user_id FK,UK
        varchar full_name
        varchar phone
        varchar timezone
        varchar currency
        varchar theme
    }
    document_categories {
        int id PK
        varchar code UK
        varchar name
    }
    documents {
        bigint id PK
        bigint user_id FK
        int category_id FK
        varchar title
        text description
        varchar original_filename
        varchar stored_filename UK
        varchar mime_type
        bigint size_bytes
        varchar sha256
        varchar processing_status
        timestamp created_at
    }
    document_tags {
        bigint id PK
        bigint document_id FK
        varchar tag
    }
    extracted_data {
        bigint id PK
        bigint document_id FK
        varchar field_type
        varchar field_value
        decimal confidence
        varchar status
        varchar source_snippet
    }
    tasks {
        bigint id PK
        bigint user_id FK
        bigint document_id FK
        varchar title
        text description
        varchar priority
        varchar status
        varchar category
        date due_date
        timestamp completed_at
    }
    reminders {
        bigint id PK
        bigint user_id FK
        bigint task_id FK
        bigint document_id FK
        bigint subscription_id FK
        varchar title
        varchar category
        timestamp first_due_at
        varchar recurrence
        int advance_minutes
        varchar status
    }
    reminder_occurrences {
        bigint id PK
        bigint reminder_id FK
        timestamp scheduled_for
        varchar status
        timestamp snoozed_until
        timestamp fired_at
    }
    subscriptions {
        bigint id PK
        bigint user_id FK
        varchar name
        decimal amount
        varchar billing_cycle
        date next_billing_date
        varchar category
        varchar payment_method
        varchar status
        text description
    }
    expenses {
        bigint id PK
        bigint user_id FK
        varchar title
        text description
        decimal amount
        varchar category
        date expense_date
        varchar payment_method
        timestamp created_at
        timestamp updated_at
    }
    monthly_budgets {
        bigint id PK
        bigint user_id FK
        smallint budget_year
        tinyint budget_month
        decimal amount
    }
    life_events {
        bigint id PK
        bigint user_id FK
        varchar title
        varchar event_type
        timestamp starts_at
        timestamp ends_at
        boolean all_day
    }
    notifications {
        bigint id PK
        bigint user_id FK
        bigint occurrence_id FK
        varchar type
        varchar title
        varchar message
        boolean is_read
        timestamp created_at
    }
    activity_logs {
        bigint id PK
        bigint user_id FK
        varchar action
        varchar entity_type
        bigint entity_id
        timestamp created_at
    }
```

## Relationship notes

| Relationship | Behavior |
|---|---|
| `users` 1—1 `user_profiles` | Profile separated so auth data stays minimal. Cascade delete. |
| `users` 1—N everything else | Cascade delete (account deletion wipes personal data; files removed by service). |
| `documents` N—1 `document_categories` | Lookup table seeded by migration (8 categories). Not deletable by users. |
| `documents` 1—N `document_tags` | `UNIQUE(document_id, tag)`. Tags are per-document strings. |
| `documents` 1—N `extracted_data` | Each row has `status` (`PENDING_REVIEW`, `CONFIRMED`, `REJECTED`) and a `confidence`. |
| `reminders` 1—N `reminder_occurrences` | `UNIQUE(reminder_id, scheduled_for)` prevents duplicate firing. |
| `tasks`/`documents`/`subscriptions` -> `reminders` | Optional links (`ON DELETE SET NULL` or cascade where the reminder is meaningless without its source). |
| `notifications` -> `reminder_occurrences` | Optional; also used for system notices. |

## Planned indexes

- `documents(user_id, created_at)`, `documents(user_id, category_id)`, `FULLTEXT(title, description)` or `LIKE` search to start
- `tasks(user_id, status, due_date)`
- `reminder_occurrences(status, scheduled_for)` — the scheduler's hot query
- `subscriptions(user_id, status, next_renewal_date)`
- `expenses(user_id, expense_date)`
- `notifications(user_id, is_read, created_at)`
- `extracted_data(document_id, field_type)`

## Design choices worth defending in an interview

- **Rule vs occurrence split** for reminders: a recurring reminder is one rule row plus many occurrence rows, giving reliable de-duplication, snooze, and history.
- **`DATE` vs `TIMESTAMP`:** "bill due on 15 Dec" is a calendar date; "remind me at 9:00" is an instant stored in UTC.
- **No card numbers or credentials anywhere.** `payment_method_label` is free text like "UPI" or "HDFC card".
- **Tables kept lean:** `activity_logs` is an audit trail (login, upload, delete), not a generic dump.

## Migration plan (Flyway)

Migrations are added per phase, never edited after being applied:
`V1__users_and_profiles.sql` (Phase 2) · `V2__documents.sql` (Phase 4) · `V3__tasks.sql` (Phase 6) · `V4__reminders_and_notifications.sql` (Phase 7) · `V5__expenses_budgets_and_subscriptions.sql` (Phase 8).
Tables are created in the phase that needs them, so each phase stays testable.

Phase 8 stores all monetary values as `DECIMAL(12,2)`. Expenses, budgets, and subscriptions are
owned by `users` with cascading foreign keys; monthly budgets are unique per user, year, and month.
Expense queries are indexed by user/date and user/category/date, while subscription renewal queries
are indexed by user/status/next-billing-date. Only payment method labels are stored, never card data.
