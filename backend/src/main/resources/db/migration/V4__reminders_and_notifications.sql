CREATE TABLE reminders (
    id                   BIGINT       NOT NULL AUTO_INCREMENT,
    user_id              BIGINT       NOT NULL,
    title                VARCHAR(150) NOT NULL,
    description          TEXT         NULL,
    reminder_date_time   DATETIME(6)  NOT NULL,
    status               VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    priority             VARCHAR(10)  NOT NULL DEFAULT 'MEDIUM',
    created_at           DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at           DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    INDEX idx_reminders_user_status_time (user_id, status, reminder_date_time),
    INDEX idx_reminders_status_time (status, reminder_date_time),
    CONSTRAINT chk_reminders_status CHECK (status IN ('PENDING', 'COMPLETED', 'DISMISSED')),
    CONSTRAINT chk_reminders_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
    CONSTRAINT fk_reminders_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE notifications (
    id                   BIGINT       NOT NULL AUTO_INCREMENT,
    user_id              BIGINT       NOT NULL,
    reminder_id          BIGINT       NULL,
    notification_type   VARCHAR(30)  NOT NULL,
    title                VARCHAR(200) NOT NULL,
    message              TEXT         NOT NULL,
    created_at           DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    read_at              DATETIME(6)  NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_notifications_reminder UNIQUE (reminder_id),
    INDEX idx_notifications_user_created (user_id, created_at),
    INDEX idx_notifications_user_read (user_id, read_at),
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_notifications_reminder FOREIGN KEY (reminder_id) REFERENCES reminders (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
