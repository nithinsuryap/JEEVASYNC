package com.jeevasync.notification.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class ReminderNotificationScheduler {

    private static final Logger log = LoggerFactory.getLogger(ReminderNotificationScheduler.class);

    private final NotificationService notificationService;

    public ReminderNotificationScheduler(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @Scheduled(fixedDelayString = "${app.reminders.scheduler-delay-ms:15000}")
    public void processDueReminders() {
        try {
            int created = notificationService.createDueReminderNotifications();
            if (created > 0) {
                log.info("Created {} due reminder notification(s)", created);
            }
        } catch (DataAccessException exception) {
            log.error("Could not process due reminder notifications; the next scheduled run will retry.", exception);
        }
    }
}
