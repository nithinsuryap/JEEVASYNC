package com.jeevasync.auth;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class AuthControllerTest {

    private AuthService authService;
    private PasswordResetService passwordResetService;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        authService = mock(AuthService.class);
        passwordResetService = mock(PasswordResetService.class);
        mvc = MockMvcBuilders.standaloneSetup(new AuthController(authService, passwordResetService)).build();
    }

    @Test
    void forgotPasswordRouteAcceptsValidRequest() throws Exception {
        mvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"person@example.test\"}"))
                .andExpect(status().isAccepted());

        verify(passwordResetService).requestReset(
                new com.jeevasync.auth.dto.ForgotPasswordRequest("person@example.test"));
    }

    @Test
    void resetPasswordRouteReturnsNoContentForSuccessfulReset() throws Exception {
        mvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"one-time-token\",\"newPassword\":\"NewPass123\"}"))
                .andExpect(status().isNoContent());

        verify(passwordResetService).resetPassword(
                new com.jeevasync.auth.dto.ResetPasswordRequest("one-time-token", "NewPass123"));
    }
}
