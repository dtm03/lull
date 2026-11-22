package com.travelplanner.trip.dto;

import com.travelplanner.trip.Trip;
import com.travelplanner.trip.TripMember;
import com.travelplanner.trip.TripRole;
import com.travelplanner.trip.TripVisibility;
import com.travelplanner.user.dto.UserDto;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public final class TripDtos {

    private TripDtos() {}

    public record TripDto(
            UUID id, String title, String summary, LocalDate startDate, LocalDate endDate,
            String coverImageUrl, TripVisibility visibility, String baseCurrency, UserDto owner,
            long memberCount, TripRole myRole, Instant createdAt) {

        public static TripDto of(Trip trip, long memberCount, TripRole myRole) {
            return new TripDto(trip.getId(), trip.getTitle(), trip.getSummary(), trip.getStartDate(),
                    trip.getEndDate(), trip.getCoverImageUrl(), trip.getVisibility(),
                    trip.getBaseCurrency(), UserDto.publicProfile(trip.getOwner()), memberCount,
                    myRole, trip.getCreatedAt());
        }
    }

    public record TripMemberDto(UUID id, UserDto user, TripRole role, Instant joinedAt) {

        public static TripMemberDto from(TripMember member) {
            return new TripMemberDto(member.getId(), UserDto.publicProfile(member.getUser()),
                    member.getRole(), member.getJoinedAt());
        }
    }

    public record CreateTripRequest(
            @NotBlank @Size(max = 200) String title,
            @Size(max = 1000) String summary,
            LocalDate startDate,
            LocalDate endDate,
            TripVisibility visibility,
            @Size(min = 3, max = 3) String baseCurrency,
            @Size(max = 1000) String coverImageUrl) {}

    /** Every field is optional; only the ones present are applied. */
    public record UpdateTripRequest(
            @Size(max = 200) String title,
            @Size(max = 1000) String summary,
            LocalDate startDate,
            LocalDate endDate,
            TripVisibility visibility,
            @Size(min = 3, max = 3) String baseCurrency,
            @Size(max = 1000) String coverImageUrl) {}

    public record AddMemberRequest(@NotBlank @Email String email, TripRole role) {}
}
