package com.travelplanner.auth;

import com.travelplanner.auth.dto.AuthDtos.AuthResponse;
import com.travelplanner.auth.dto.AuthDtos.LoginRequest;
import com.travelplanner.auth.dto.AuthDtos.RegisterRequest;
import com.travelplanner.common.ApiException;
import com.travelplanner.user.User;
import com.travelplanner.user.UserRepository;
import com.travelplanner.user.dto.UserDto;
import java.util.Locale;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, TokenService tokens) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (users.existsByEmail(email)) {
            throw ApiException.conflict("An account with that email already exists");
        }
        User user = new User();
        user.setEmail(email);
        user.setDisplayName(request.displayName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        if (request.homeCountryCode() != null && !request.homeCountryCode().isBlank()) {
            user.setHomeCountryCode(request.homeCountryCode().toUpperCase(Locale.ROOT));
        }
        users.save(user);
        return respondWithTokens(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = users.findByEmail(normalizeEmail(request.email()))
                .orElseThrow(() -> ApiException.unauthorized("Email or password is incorrect"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Email or password is incorrect");
        }
        return respondWithTokens(user);
    }

    @Transactional
    public AuthResponse refresh(String refreshToken) {
        UUID userId = tokens.rotateRefreshToken(refreshToken);
        User user = users.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
        return respondWithTokens(user);
    }

    @Transactional
    public void logout(UUID userId) {
        tokens.revokeAll(userId);
    }

    @Transactional(readOnly = true)
    public UserDto currentUser(UUID userId) {
        return users.findById(userId)
                .map(UserDto::from)
                .orElseThrow(() -> ApiException.notFound("User"));
    }

    private AuthResponse respondWithTokens(User user) {
        return new AuthResponse(
                tokens.createAccessToken(user),
                tokens.issueRefreshToken(user.getId()),
                tokens.accessTokenSeconds(),
                UserDto.from(user));
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
