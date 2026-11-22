package com.travelplanner.importing.dto;

import com.travelplanner.booking.dto.BookingDtos.BookingDto;
import com.travelplanner.document.ParseStatus;
import com.travelplanner.importing.TripSuggestionService.Suggestion;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import java.util.UUID;

public final class ImportDtos {

    private ImportDtos() {}

    public record SuggestionDto(UUID tripId, String tripTitle, int score, String reason) {

        public static SuggestionDto from(Suggestion suggestion) {
            return new SuggestionDto(suggestion.tripId(), suggestion.tripTitle(),
                    suggestion.score(), suggestion.reason());
        }
    }

    /**
     * @param confidence  how sure the parser is about this booking, 0-100
     * @param warnings    things the user should check before accepting it
     * @param suggestions the trips this booking most likely belongs to, best first
     */
    public record ImportedBookingDto(BookingDto booking, int confidence, List<String> warnings,
            List<SuggestionDto> suggestions) {}

    public record ImportResponse(UUID documentId, ParseStatus parseStatus, String message,
            List<ImportedBookingDto> bookings) {}

    public record ImportTextRequest(@NotBlank String text) {}
}
