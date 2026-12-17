package com.jeevasync.auth;

@FunctionalInterface
public interface PasswordResetEmailSender {

    void sendResetLink(String recipient, String resetUrl);
}
