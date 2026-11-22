package com.travelplanner.auth;

import java.util.UUID;

/** The caller behind the current request, resolved from the bearer token. */
public record AuthUser(UUID id, String email) {}
