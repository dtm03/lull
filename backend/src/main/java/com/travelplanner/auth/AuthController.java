package com.travelplanner.auth;

import com.travelplanner.auth.dto.AuthDtos.AuthResponse;
import com.travelplanner.auth.dto.AuthDtos.LoginRequest;
import com.travelplanner.auth.dto.AuthDtos.RefreshRequest;
import com.travelplanner.auth.dto.AuthDtos.RegisterRequest;
import com.travelplanner.user.dto.UserDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return authService.refresh(request.refreshToken());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(AuthUser caller) {
        authService.logout(caller.id());
    }

    @GetMapping("/me")
    public UserDto me(AuthUser caller) {
        return authService.currentUser(caller.id());
    }
}
