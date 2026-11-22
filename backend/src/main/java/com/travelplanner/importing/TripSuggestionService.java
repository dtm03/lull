package com.travelplanner.importing;

import com.travelplanner.booking.Booking;
import com.travelplanner.booking.BookingRepository;
import com.travelplanner.booking.Place;
import com.travelplanner.geo.Distances;
import com.travelplanner.trip.Trip;
import com.travelplanner.trip.TripMemberRepository;
import com.travelplanner.trip.TripRepository;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Works out which of a traveller's trips an imported booking most likely belongs to.
 *
 * <p>Scoring has two independent halves: how well the booking's date fits the trip's dates (up to
 * {@value #MAX_DATE_SCORE} points) and how close its location is to where the trip already goes
 * (up to {@value #MAX_PLACE_SCORE}). Each contributing signal also produces a sentence, so the app
 * can tell the user *why* a trip was suggested rather than showing a bare number.
 */
@Service
public class TripSuggestionService {

    private static final int MAX_DATE_SCORE = 60;
    private static final int MAX_PLACE_SCORE = 40;
    /** Below this, a trip is a worse guess than leaving the booking in the inbox. */
    private static final int MIN_SCORE_TO_SUGGEST = 25;
    private static final int NEARBY_KM = 300;
    private static final DateTimeFormatter DAY_MONTH =
            DateTimeFormatter.ofPattern("d MMM", Locale.ENGLISH);

    private final TripRepository trips;
    private final TripMemberRepository tripMembers;
    private final BookingRepository bookings;

    public TripSuggestionService(TripRepository trips, TripMemberRepository tripMembers,
            BookingRepository bookings) {
        this.trips = trips;
        this.tripMembers = tripMembers;
        this.bookings = bookings;
    }

    public record Suggestion(UUID tripId, String tripTitle, int score, String reason) {}

    @Transactional(readOnly = true)
    public List<Suggestion> suggestFor(UUID userId, Booking candidate) {
        LocalDate when = candidate.getStartsAt() == null
                ? null
                : candidate.getStartsAt().atZone(ZoneOffset.UTC).toLocalDate();
        if (when == null && candidate.getPlace().isEmpty()) {
            return List.of();
        }

        List<UUID> tripIds = tripMembers.findTripIdsForUser(userId);
        if (tripIds.isEmpty()) {
            return List.of();
        }
        Map<UUID, List<Booking>> existingByTrip = bookings.findForTrips(tripIds).stream()
                .filter(booking -> !booking.getId().equals(candidate.getId()))
                .collect(Collectors.groupingBy(booking -> booking.getTrip().getId()));

        return trips.findAllById(tripIds).stream()
                .map(trip -> score(trip, when, candidate.getPlace(),
                        existingByTrip.getOrDefault(trip.getId(), List.of())))
                .filter(suggestion -> suggestion.score() >= MIN_SCORE_TO_SUGGEST)
                .sorted(Comparator.comparingInt(Suggestion::score).reversed())
                .limit(3)
                .toList();
    }

    private Suggestion score(Trip trip, LocalDate when, Place place, List<Booking> existing) {
        List<String> reasons = new ArrayList<>();
        int score = 0;
        if (when != null) {
            score += dateScore(trip, when, existing, reasons);
        }
        if (!place.isEmpty()) {
            score += placeScore(trip, place, existing, reasons);
        }
        String reason = reasons.isEmpty() ? "Loosely matches this trip" : String.join(", ", reasons);
        return new Suggestion(trip.getId(), trip.getTitle(), Math.min(score, 100), reason);
    }

    private int dateScore(Trip trip, LocalDate when, List<Booking> existing, List<String> reasons) {
        LocalDate start = trip.getStartDate();
        LocalDate end = trip.getEndDate() == null ? start : trip.getEndDate();

        // A trip without dates of its own is still pinned down by the bookings already on it.
        if (start == null) {
            List<LocalDate> existingDates = existing.stream()
                    .filter(booking -> booking.getStartsAt() != null)
                    .map(booking -> booking.getStartsAt().atZone(ZoneOffset.UTC).toLocalDate())
                    .sorted()
                    .toList();
            if (existingDates.isEmpty()) {
                return 0;
            }
            start = existingDates.getFirst();
            end = existingDates.getLast();
        }

        if (!when.isBefore(start) && !when.isAfter(end)) {
            reasons.add("falls inside " + start.format(DAY_MONTH) + " \u2013 " + end.format(DAY_MONTH));
            return MAX_DATE_SCORE;
        }

        long daysOff = when.isBefore(start)
                ? ChronoUnit.DAYS.between(when, start)
                : ChronoUnit.DAYS.between(end, when);
        if (daysOff > 7) {
            return 0;
        }
        reasons.add(daysOff + (daysOff == 1 ? " day" : " days")
                + (when.isBefore(start) ? " before the trip starts" : " after the trip ends"));
        return (int) Math.max(0, MAX_DATE_SCORE - 7 * daysOff);
    }

    private int placeScore(Trip trip, Place place, List<Booking> existing, List<String> reasons) {
        List<Place> existingPlaces = existing.stream()
                .flatMap(booking -> List.of(booking.getPlace(), booking.getOrigin()).stream())
                .filter(candidate -> !candidate.isEmpty())
                .toList();

        if (place.getCity() != null && existingPlaces.stream()
                .anyMatch(other -> place.getCity().equalsIgnoreCase(other.getCity()))) {
            reasons.add(place.getCity() + " is already on this trip");
            return MAX_PLACE_SCORE;
        }
        if (place.hasCoordinates()) {
            boolean nearby = existingPlaces.stream()
                    .filter(Place::hasCoordinates)
                    .anyMatch(other -> Distances.km(place.getLatitude(), place.getLongitude(),
                            other.getLatitude(), other.getLongitude()) <= NEARBY_KM);
            if (nearby) {
                reasons.add("within " + NEARBY_KM + " km of somewhere else on this trip");
                return 32;
            }
        }
        if (place.getCountryCode() != null && existingPlaces.stream()
                .anyMatch(other -> place.getCountryCode().equalsIgnoreCase(other.getCountryCode()))) {
            reasons.add("same country as the rest of the trip");
            return 28;
        }
        if (place.getCity() != null
                && trip.getTitle().toLowerCase(Locale.ROOT)
                        .contains(place.getCity().toLowerCase(Locale.ROOT))) {
            reasons.add("the trip is named after " + place.getCity());
            return 20;
        }
        return 0;
    }
}
