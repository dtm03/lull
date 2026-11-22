package com.travelplanner.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "travelplanner")
public record TravelPlannerProperties(Jwt jwt, Storage storage) {

    public record Jwt(String secret, String issuer, Duration accessTokenTtl, Duration refreshTokenTtl) {}

    public record Storage(String documentsDir) {}
}
