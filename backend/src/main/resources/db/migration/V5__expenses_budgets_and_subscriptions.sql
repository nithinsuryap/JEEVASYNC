CREATE TABLE expenses (
    id             BIGINT         NOT NULL AUTO_INCREMENT,
    user_id        BIGINT         NOT NULL,
    title          VARCHAR(150)   NOT NULL,
    description    TEXT           NULL,
    amount         DECIMAL(12, 2) NOT NULL,
    category       VARCHAR(30)    NOT NULL,
    expense_date   DATE           NOT NULL,
    payment_method VARCHAR(30)    NOT NULL,
    created_at     DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at     DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_expenses_user_date (user_id, expense_date),
    INDEX idx_expenses_user_category_date (user_id, category, expense_date),
    CONSTRAINT chk_expenses_amount CHECK (amount > 0),
    CONSTRAINT chk_expenses_category CHECK (
        category IN ('FOOD', 'TRAVEL', 'SHOPPING', 'EDUCATION', 'HEALTH', 'BILLS', 'ENTERTAINMENT', 'OTHER')
    ),
    CONSTRAINT chk_expenses_payment_method CHECK (
        payment_method IN ('CASH', 'CARD', 'BANK_TRANSFER', 'UPI', 'WALLET', 'OTHER')
    ),
    CONSTRAINT fk_expenses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE monthly_budgets (
    id         BIGINT         NOT NULL AUTO_INCREMENT,
    user_id    BIGINT         NOT NULL,
    budget_year  SMALLINT     NOT NULL,
    budget_month TINYINT      NOT NULL,
    amount     DECIMAL(12, 2) NOT NULL,
    created_at DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_budgets_user_year_month UNIQUE (user_id, budget_year, budget_month),
    CONSTRAINT chk_budgets_year CHECK (budget_year BETWEEN 1 AND 9999),
    CONSTRAINT chk_budgets_month CHECK (budget_month BETWEEN 1 AND 12),
    CONSTRAINT chk_budgets_amount CHECK (amount > 0),
    CONSTRAINT fk_budgets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE subscriptions (
    id                BIGINT         NOT NULL AUTO_INCREMENT,
    user_id           BIGINT         NOT NULL,
    name              VARCHAR(150)   NOT NULL,
    amount            DECIMAL(12, 2) NOT NULL,
    billing_cycle     VARCHAR(20)    NOT NULL,
    next_billing_date DATE           NOT NULL,
    category          VARCHAR(30)    NOT NULL,
    payment_method    VARCHAR(30)    NOT NULL,
    status            VARCHAR(20)    NOT NULL DEFAULT 'ACTIVE',
    description       TEXT           NULL,
    created_at        DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at        DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_subscriptions_user_status_date (user_id, status, next_billing_date),
    CONSTRAINT chk_subscriptions_amount CHECK (amount > 0),
    CONSTRAINT chk_subscriptions_cycle CHECK (
        billing_cycle IN ('WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY')
    ),
    CONSTRAINT chk_subscriptions_status CHECK (status IN ('ACTIVE', 'PAUSED', 'CANCELLED')),
    CONSTRAINT chk_subscriptions_category CHECK (
        category IN ('FOOD', 'TRAVEL', 'SHOPPING', 'EDUCATION', 'HEALTH', 'BILLS', 'ENTERTAINMENT', 'OTHER')
    ),
    CONSTRAINT chk_subscriptions_payment_method CHECK (
        payment_method IN ('CASH', 'CARD', 'BANK_TRANSFER', 'UPI', 'WALLET', 'OTHER')
    ),
    CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
