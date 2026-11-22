package com.travelplanner.booking;

import com.travelplanner.booking.dto.BookingDtos.BookingDto;
import com.travelplanner.booking.dto.BookingDtos.CreateBookingRequest;
import com.travelplanner.booking.dto.BookingDtos.PlaceDto;
import com.travelplanner.booking.dto.BookingDtos.UpdateBookingRequest;
import com.travelplanner.common.ApiException;
import com.travelplanner.trip.TripRole;
import com.travelplanner.trip.TripService;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

    private final BookingRepository bookings;
    private final TripService tripService;

    public BookingService(BookingRepository bookings, TripService tripService) {
        this.bookings = bookings;
        this.tripService = tripService;
    }

    @Transactional(readOnly = true)
    public List<BookingDto> itinerary(UUID tripId, UUID callerId) {
        tripService.access(tripId, callerId);
        return bookings.findItinerary(tripId).stream().map(BookingDto::from).toList();
    }

    /** Imported bookings that have not been filed onto a trip yet. */
    @Transactional(readOnly = true)
    public List<BookingDto> inbox(UUID callerId) {
        return bookings.findInbox(callerId).stream().map(BookingDto::from).toList();
    }

    @Transactional
    public BookingDto create(UUID tripId, UUID callerId, CreateBookingRequest request) {
        Booking booking = new Booking();
        booking.setTrip(tripService.access(tripId, callerId).requireRole(TripRole.EDITOR).trip());
        booking.setCreatedBy(callerId);
        booking.setType(request.type());
        booking.setTitle(request.title().trim());
        booking.setNotes(request.notes());
        booking.setProvider(request.provider());
        booking.setConfirmationCode(request.confirmationCode());
        booking.setStartsAt(request.startsAt());
        booking.setEndsAt(request.endsAt());
        booking.setTimeZone(request.timeZone());
        booking.setAddress(request.address());
        booking.setPlace(toPlace(request.place()));
        booking.setOrigin(toPlace(request.origin()));
        booking.setCarrierCode(upper(request.carrierCode()));
        booking.setVehicleNumber(upper(request.vehicleNumber()));
        booking.setSeat(request.seat());
        booking.setBookingClass(request.bookingClass());
        booking.setPriceAmount(request.priceAmount());
        booking.setPriceCurrency(upper(request.priceCurrency()));
        booking.setSource(BookingSource.MANUAL);
        validateRange(booking);
        return BookingDto.from(bookings.save(booking));
    }

    @Transactional
    public BookingDto update(UUID bookingId, UUID callerId, UpdateBookingRequest request) {
        Booking booking = loadForWriting(bookingId, callerId);

        if (request.type() != null) {
            booking.setType(request.type());
        }
        if (request.title() != null) {
            booking.setTitle(request.title().trim());
        }
        if (request.notes() != null) {
            booking.setNotes(request.notes());
        }
        if (request.provider() != null) {
            booking.setProvider(request.provider());
        }
        if (request.confirmationCode() != null) {
            booking.setConfirmationCode(request.confirmationCode());
        }
        if (request.startsAt() != null) {
            booking.setStartsAt(request.startsAt());
        }
        if (request.endsAt() != null) {
            booking.setEndsAt(request.endsAt());
        }
        if (request.timeZone() != null) {
            booking.setTimeZone(request.timeZone());
        }
        if (request.address() != null) {
            booking.setAddress(request.address());
        }
        if (request.place() != null) {
            booking.setPlace(request.place().toEntity());
        }
        if (request.origin() != null) {
            booking.setOrigin(request.origin().toEntity());
        }
        if (request.carrierCode() != null) {
            booking.setCarrierCode(upper(request.carrierCode()));
        }
        if (request.vehicleNumber() != null) {
            booking.setVehicleNumber(upper(request.vehicleNumber()));
        }
        if (request.seat() != null) {
            booking.setSeat(request.seat());
        }
        if (request.bookingClass() != null) {
            booking.setBookingClass(request.bookingClass());
        }
        if (request.priceAmount() != null) {
            booking.setPriceAmount(request.priceAmount());
        }
        if (request.priceCurrency() != null) {
            booking.setPriceCurrency(upper(request.priceCurrency()));
        }
        validateRange(booking);
        return BookingDto.from(bookings.save(booking));
    }

    /** Files an imported booking onto a trip, which is what the import suggestions lead to. */
    @Transactional
    public BookingDto assignToTrip(UUID bookingId, UUID callerId, UUID tripId) {
        Booking booking = loadForWriting(bookingId, callerId);
        booking.setTrip(tripService.access(tripId, callerId).requireRole(TripRole.EDITOR).trip());
        return BookingDto.from(bookings.save(booking));
    }

    @Transactional
    public void delete(UUID bookingId, UUID callerId) {
        bookings.delete(loadForWriting(bookingId, callerId));
    }

    @Transactional(readOnly = true)
    public BookingDto get(UUID bookingId, UUID callerId) {
        Booking booking = bookings.findById(bookingId)
                .orElseThrow(() -> ApiException.notFound("Booking"));
        if (booking.getTrip() == null) {
            requireOwnInboxItem(booking, callerId);
        } else {
            tripService.access(booking.getTrip().getId(), callerId);
        }
        return BookingDto.from(booking);
    }

    /**
     * A booking in a trip is writable by trip editors; one still in the inbox belongs solely to
     * the person who imported it.
     */
    private Booking loadForWriting(UUID bookingId, UUID callerId) {
        Booking booking = bookings.findById(bookingId)
                .orElseThrow(() -> ApiException.notFound("Booking"));
        if (booking.getTrip() == null) {
            requireOwnInboxItem(booking, callerId);
        } else {
            tripService.access(booking.getTrip().getId(), callerId).requireRole(TripRole.EDITOR);
        }
        return booking;
    }

    private static void requireOwnInboxItem(Booking booking, UUID callerId) {
        if (!booking.getCreatedBy().equals(callerId)) {
            throw ApiException.notFound("Booking");
        }
    }

    private static void validateRange(Booking booking) {
        if (booking.getStartsAt() != null && booking.getEndsAt() != null
                && booking.getEndsAt().isBefore(booking.getStartsAt())) {
            throw ApiException.badRequest("The booking cannot end before it starts");
        }
    }

    private static Place toPlace(PlaceDto dto) {
        return dto == null ? new Place() : dto.toEntity();
    }

    private static String upper(String value) {
        return value == null ? null : value.toUpperCase(Locale.ROOT);
    }
}
