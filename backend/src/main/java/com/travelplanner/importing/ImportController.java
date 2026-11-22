package com.travelplanner.importing;

import com.travelplanner.auth.AuthUser;
import com.travelplanner.booking.BookingRepository;
import com.travelplanner.common.ApiException;
import com.travelplanner.importing.dto.ImportDtos.ImportResponse;
import com.travelplanner.importing.dto.ImportDtos.ImportTextRequest;
import com.travelplanner.importing.dto.ImportDtos.SuggestionDto;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/imports")
public class ImportController {

    private final ImportService importService;
    private final TripSuggestionService suggestionService;
    private final BookingRepository bookings;

    public ImportController(ImportService importService, TripSuggestionService suggestionService,
            BookingRepository bookings) {
        this.importService = importService;
        this.suggestionService = suggestionService;
        this.bookings = bookings;
    }

    /** Uploads a ticket (PDF, calendar invite, saved email or screenshot). */
    @PostMapping(path = "/file", consumes = "multipart/form-data")
    public ImportResponse importFile(AuthUser caller, @RequestPart("file") MultipartFile file) {
        if (file.isEmpty()) {
            throw ApiException.badRequest("The uploaded file is empty");
        }
        try {
            return importService.importFile(caller.id(), file.getOriginalFilename(),
                    file.getContentType(), file.getBytes());
        } catch (IOException e) {
            throw ApiException.badRequest("The uploaded file could not be read");
        }
    }

    /** Imports a confirmation that was copied and pasted as text. */
    @PostMapping("/text")
    public ImportResponse importText(AuthUser caller,
            @Valid @RequestBody ImportTextRequest request) {
        return importService.importText(caller.id(), request.text());
    }

    /** Re-runs trip matching for a booking, e.g. after the user has corrected its date. */
    @GetMapping("/suggestions/{bookingId}")
    public List<SuggestionDto> suggestions(AuthUser caller, @PathVariable UUID bookingId) {
        var booking = bookings.findById(bookingId)
                .orElseThrow(() -> ApiException.notFound("Booking"));
        if (!booking.getCreatedBy().equals(caller.id())) {
            throw ApiException.notFound("Booking");
        }
        return suggestionService.suggestFor(caller.id(), booking).stream()
                .map(SuggestionDto::from)
                .toList();
    }
}
