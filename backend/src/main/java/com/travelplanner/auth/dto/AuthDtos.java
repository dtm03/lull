package com.travelplanner.auth.dto;

import com.travelplanner.user.dto.UserDto;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
            String password,
            @NotBlank @Size(max = 100) String displayName,
            @Size(max = 2) String homeCountryCode) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record AuthResponse(
            String accessToken, String refreshToken, long expiresInSeconds, UserDto user) {}
}
