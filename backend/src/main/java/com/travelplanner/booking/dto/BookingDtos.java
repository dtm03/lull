package com.travelplanner.booking.dto;

import com.travelplanner.booking.Booking;
import com.travelplanner.booking.BookingSource;
import com.travelplanner.booking.BookingType;
import com.travelplanner.booking.Place;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class BookingDtos {

    private BookingDtos() {}

    public record PlaceDto(String name, String city, String countryCode, Double latitude,
            Double longitude, String iataCode) {

        public static PlaceDto from(Place place) {
            if (place == null || place.isEmpty()) {
                return null;
            }
            return new PlaceDto(place.getName(), place.getCity(), place.getCountryCode(),
                    place.getLatitude(), place.getLongitude(), place.getIataCode());
        }

        public Place toEntity() {
            return new Place(name, city, countryCode, latitude, longitude, iataCode);
        }
    }

    public record BookingDto(
            UUID id, UUID tripId, BookingType type, String title, String notes, String provider,
            String confirmationCode, Instant startsAt, Instant endsAt, String timeZone,
            String address, PlaceDto place, PlaceDto origin, String carrierCode,
            String vehicleNumber, String seat, String bookingClass, BigDecimal priceAmount,
            String priceCurrency, BookingSource source, UUID documentId, Instant createdAt) {

        public static BookingDto from(Booking booking) {
            return new BookingDto(
                    booking.getId(),
                    booking.getTrip() == null ? null : booking.getTrip().getId(),
                    booking.getType(), booking.getTitle(), booking.getNotes(),
                    booking.getProvider(), booking.getConfirmationCode(), booking.getStartsAt(),
                    booking.getEndsAt(), booking.getTimeZone(), booking.getAddress(),
                    PlaceDto.from(booking.getPlace()), PlaceDto.from(booking.getOrigin()),
                    booking.getCarrierCode(), booking.getVehicleNumber(), booking.getSeat(),
                    booking.getBookingClass(), booking.getPriceAmount(),
                    booking.getPriceCurrency(), booking.getSource(), booking.getDocumentId(),
                    booking.getCreatedAt());
        }
    }

    public record CreateBookingRequest(
            @NotNull BookingType type,
            @NotBlank @Size(max = 300) String title,
            String notes,
            @Size(max = 150) String provider,
            @Size(max = 100) String confirmationCode,
            Instant startsAt,
            Instant endsAt,
            @Size(max = 64) String timeZone,
            @Size(max = 400) String address,
            PlaceDto place,
            PlaceDto origin,
            @Size(max = 8) String carrierCode,
            @Size(max = 16) String vehicleNumber,
            @Size(max = 16) String seat,
            @Size(max = 40) String bookingClass,
            BigDecimal priceAmount,
            @Size(min = 3, max = 3) String priceCurrency) {}

    /** Every field is optional; only the ones present are applied. */
    public record UpdateBookingRequest(
            BookingType type,
            @Size(max = 300) String title,
            String notes,
            @Size(max = 150) String provider,
            @Size(max = 100) String confirmationCode,
            Instant startsAt,
            Instant endsAt,
            @Size(max = 64) String timeZone,
            @Size(max = 400) String address,
            PlaceDto place,
            PlaceDto origin,
            @Size(max = 8) String carrierCode,
            @Size(max = 16) String vehicleNumber,
            @Size(max = 16) String seat,
            @Size(max = 40) String bookingClass,
            BigDecimal priceAmount,
            @Size(min = 3, max = 3) String priceCurrency) {}

    public record AssignTripRequest(@NotNull UUID tripId) {}
}
