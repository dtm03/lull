package com.travelplanner.auth;

import com.travelplanner.common.ApiException;
import com.travelplanner.config.TravelPlannerProperties;
import com.travelplanner.user.User;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TokenService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final JwtEncoder jwtEncoder;
    private final TravelPlannerProperties properties;
    private final RefreshTokenRepository refreshTokens;

    public TokenService(JwtEncoder jwtEncoder, TravelPlannerProperties properties,
            RefreshTokenRepository refreshTokens) {
        this.jwtEncoder = jwtEncoder;
        this.properties = properties;
        this.refreshTokens = refreshTokens;
    }

    public String createAccessToken(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(properties.jwt().issuer())
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(properties.jwt().accessTokenTtl()))
                .claim("email", user.getEmail())
                .claim("name", user.getDisplayName())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    public long accessTokenSeconds() {
        return properties.jwt().accessTokenTtl().toSeconds();
    }

    /** Creates an opaque refresh token; only its hash is persisted. */
    public String issueRefreshToken(UUID userId) {
        byte[] raw = new byte[32];
        RANDOM.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);

        RefreshToken entity = new RefreshToken();
        entity.setUserId(userId);
        entity.setTokenHash(hash(token));
        entity.setExpiresAt(Instant.now().plus(properties.jwt().refreshTokenTtl()));
        refreshTokens.save(entity);
        return token;
    }

    /**
     * Validates a refresh token and revokes it, so a token can only be redeemed once.
     *
     * @return the id of the user the token belonged to
     */
    @Transactional
    public UUID rotateRefreshToken(String token) {
        RefreshToken stored = refreshTokens.findByTokenHash(hash(token))
                .orElseThrow(() -> ApiException.unauthorized("Refresh token is not valid"));
        if (!stored.isUsable()) {
            throw ApiException.unauthorized("Refresh token has expired");
        }
        stored.setRevokedAt(Instant.now());
        refreshTokens.save(stored);
        return stored.getUserId();
    }

    @Transactional
    public void revokeAll(UUID userId) {
        refreshTokens.revokeAllForUser(userId);
    }

    private static String hash(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is required but unavailable", e);
        }
    }
}
