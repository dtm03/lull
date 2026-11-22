package com.travelplanner.booking;

import com.travelplanner.auth.AuthUser;
import com.travelplanner.booking.dto.BookingDtos.AssignTripRequest;
import com.travelplanner.booking.dto.BookingDtos.BookingDto;
import com.travelplanner.booking.dto.BookingDtos.CreateBookingRequest;
import com.travelplanner.booking.dto.BookingDtos.UpdateBookingRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping("/api/trips/{tripId}/bookings")
    public List<BookingDto> itinerary(AuthUser caller, @PathVariable UUID tripId) {
        return bookingService.itinerary(tripId, caller.id());
    }

    @PostMapping("/api/trips/{tripId}/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingDto create(AuthUser caller, @PathVariable UUID tripId,
            @Valid @RequestBody CreateBookingRequest request) {
        return bookingService.create(tripId, caller.id(), request);
    }

    /** Imported bookings waiting to be filed onto a trip. */
    @GetMapping("/api/bookings/inbox")
    public List<BookingDto> inbox(AuthUser caller) {
        return bookingService.inbox(caller.id());
    }

    @GetMapping("/api/bookings/{bookingId}")
    public BookingDto get(AuthUser caller, @PathVariable UUID bookingId) {
        return bookingService.get(bookingId, caller.id());
    }

    @PatchMapping("/api/bookings/{bookingId}")
    public BookingDto update(AuthUser caller, @PathVariable UUID bookingId,
            @Valid @RequestBody UpdateBookingRequest request) {
        return bookingService.update(bookingId, caller.id(), request);
    }

    @PostMapping("/api/bookings/{bookingId}/trip")
    public BookingDto assignToTrip(AuthUser caller, @PathVariable UUID bookingId,
            @Valid @RequestBody AssignTripRequest request) {
        return bookingService.assignToTrip(bookingId, caller.id(), request.tripId());
    }

    @DeleteMapping("/api/bookings/{bookingId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(AuthUser caller, @PathVariable UUID bookingId) {
        bookingService.delete(bookingId, caller.id());
    }
}
