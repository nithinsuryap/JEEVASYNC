package com.jeevasync.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100, message = "Full name must be 2 to 100 characters")
        String fullName,

        @Pattern(regexp = "^[+0-9 ()-]{0,20}$", message = "Phone number may contain digits, spaces, + ( ) - only")
        String phone,

        @NotBlank(message = "Timezone is required")
        String timezone,

        @NotBlank(message = "Currency is required")
        @Pattern(regexp = "^[A-Z]{3}$", message = "Currency must be a 3-letter code such as INR")
        String currency,

        @NotBlank(message = "Theme is required")
        @Pattern(regexp = "^(light|dark)$", message = "Theme must be light or dark")
        String theme) {
}
