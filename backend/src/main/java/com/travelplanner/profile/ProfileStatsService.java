package com.travelplanner.profile;

import com.travelplanner.booking.Booking;
import com.travelplanner.booking.BookingRepository;
import com.travelplanner.booking.Place;
import com.travelplanner.geo.CountryDirectory;
import com.travelplanner.profile.dto.ProfileDtos.ProfileStats;
import com.travelplanner.profile.dto.ProfileDtos.VisitedCity;
import com.travelplanner.profile.dto.ProfileDtos.VisitedCountry;
import com.travelplanner.trip.TripMemberRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Builds the "where have I been" numbers for the profile tab.
 *
 * <p>Nothing is stored for this: visited countries and cities are derived from the bookings on
 * the trips the user belongs to, so correcting a booking's location immediately fixes the stats.
 */
@Service
public class ProfileStatsService {

    private final TripMemberRepository tripMembers;
    private final BookingRepository bookings;
    private final CountryDirectory countries;

    public ProfileStatsService(TripMemberRepository tripMembers, BookingRepository bookings,
            CountryDirectory countries) {
        this.tripMembers = tripMembers;
        this.bookings = bookings;
        this.countries = countries;
    }

    @Transactional(readOnly = true)
    public ProfileStats forUser(UUID userId) {
        List<UUID> tripIds = tripMembers.findTripIdsForUser(userId);
        if (tripIds.isEmpty()) {
            return new ProfileStats(0, 0, 0, 0, List.of(), List.of(), Map.of());
        }

        List<Booking> all = bookings.findForTrips(tripIds);
        Map<String, CityTally> cityTallies = new LinkedHashMap<>();
        Map<String, BigDecimal> spend = new TreeMap<>();

        for (Booking booking : all) {
            LocalDate when = booking.getStartsAt() == null
                    ? null
                    : booking.getStartsAt().atZone(ZoneOffset.UTC).toLocalDate();

            // Both ends of a transport leg count as somewhere you have been.
            tally(cityTallies, booking.getPlace(), when);
            tally(cityTallies, booking.getOrigin(), when);

            if (booking.getPriceAmount() != null) {
                String currency = booking.getPriceCurrency() == null
                        ? "EUR"
                        : booking.getPriceCurrency();
                spend.merge(currency, booking.getPriceAmount(), BigDecimal::add);
            }
        }

        List<VisitedCity> cities = cityTallies.values().stream()
                .map(tally -> new VisitedCity(tally.city, tally.countryCode,
                        countries.nameOf(tally.countryCode), tally.latitude, tally.longitude,
                        tally.visits, tally.firstVisit))
                .sorted(Comparator.comparing(VisitedCity::countryName)
                        .thenComparing(VisitedCity::city))
                .toList();

        List<VisitedCountry> visitedCountries = summariseCountries(cities, cityTallies.values());

        return new ProfileStats(tripIds.size(), all.size(), visitedCountries.size(), cities.size(),
                visitedCountries, cities, spend);
    }

    private List<VisitedCountry> summariseCountries(List<VisitedCity> cities,
            Iterable<CityTally> tallies) {
        Map<String, long[]> counters = new LinkedHashMap<>();
        Map<String, LocalDate> earliest = new LinkedHashMap<>();

        for (CityTally tally : tallies) {
            if (tally.countryCode == null) {
                continue;
            }
            long[] counter = counters.computeIfAbsent(tally.countryCode, key -> new long[2]);
            counter[0] += 1;
            counter[1] += tally.visits;
            if (tally.firstVisit != null) {
                earliest.merge(tally.countryCode, tally.firstVisit,
                        (a, b) -> a.isBefore(b) ? a : b);
            }
        }

        List<VisitedCountry> result = new ArrayList<>();
        counters.forEach((code, counter) -> result.add(new VisitedCountry(code,
                countries.nameOf(code), counter[0], counter[1], earliest.get(code))));
        result.sort(Comparator.comparing(VisitedCountry::name));
        return result;
    }

    private static void tally(Map<String, CityTally> tallies, Place place, LocalDate when) {
        if (place == null || place.isEmpty() || place.getCity() == null) {
            return;
        }
        String key = place.getCity().toLowerCase(Locale.ROOT) + "|"
                + (place.getCountryCode() == null ? "" : place.getCountryCode());

        CityTally tally = tallies.computeIfAbsent(key, ignored -> {
            CityTally fresh = new CityTally();
            fresh.city = place.getCity();
            fresh.countryCode = place.getCountryCode();
            return fresh;
        });
        tally.visits += 1;
        if (tally.latitude == null && place.hasCoordinates()) {
            tally.latitude = place.getLatitude();
            tally.longitude = place.getLongitude();
        }
        if (when != null && (tally.firstVisit == null || when.isBefore(tally.firstVisit))) {
            tally.firstVisit = when;
        }
    }

    private static final class CityTally {
        private String city;
        private String countryCode;
        private Double latitude;
        private Double longitude;
        private long visits;
        private LocalDate firstVisit;
    }
}
