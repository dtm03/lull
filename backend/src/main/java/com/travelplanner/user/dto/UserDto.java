package com.travelplanner.user.dto;

import com.travelplanner.user.User;
import java.util.UUID;

public record UserDto(
        UUID id, String email, String displayName, String avatarUrl, String homeCountryCode,
        String bio) {

    public static UserDto from(User user) {
        return new UserDto(user.getId(), user.getEmail(), user.getDisplayName(), user.getAvatarUrl(),
                user.getHomeCountryCode(), user.getBio());
    }

    /** Variant without the email address, for users you only share a trip with. */
    public static UserDto publicProfile(User user) {
        return new UserDto(user.getId(), null, user.getDisplayName(), user.getAvatarUrl(),
                user.getHomeCountryCode(), user.getBio());
    }
}
