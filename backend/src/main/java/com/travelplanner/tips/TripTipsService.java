package com.travelplanner.tips;

import com.travelplanner.booking.Booking;
import com.travelplanner.booking.BookingRepository;
import com.travelplanner.booking.BookingType;
import com.travelplanner.booking.Place;
import com.travelplanner.geo.Country;
import com.travelplanner.geo.CountryDirectory;
import com.travelplanner.trip.Trip;
import com.travelplanner.trip.TripService;
import com.travelplanner.tips.dto.TipsDtos.CountryTips;
import com.travelplanner.tips.dto.TipsDtos.TripTips;
import com.travelplanner.user.UserRepository;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Produces the practical reminders shown on a trip: what to tip, which plug to pack, whether the
 * currency differs from home.
 *
 * <p>The advice is derived from the trip's own bookings combined with bundled country reference
 * data, so it works offline and costs nothing. Swapping in a language model later means
 * replacing this one class.
 */
@Service
public class TripTipsService {

    private final TripService trips;
    private final BookingRepository bookings;
    private final CountryDirectory countries;
    private final UserRepository users;

    public TripTipsService(TripService trips, BookingRepository bookings,
            CountryDirectory countries, UserRepository users) {
        this.trips = trips;
        this.bookings = bookings;
        this.countries = countries;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public TripTips forTrip(UUID tripId, UUID callerId) {
        Trip trip = trips.access(tripId, callerId).trip();
        List<Booking> itinerary = bookings.findItinerary(tripId);

        Optional<Country> home = users.findById(callerId)
                .map(user -> user.getHomeCountryCode())
                .flatMap(countries::find);

        Set<String> destinationCodes = new LinkedHashSet<>();
        for (Booking booking : itinerary) {
            addCode(destinationCodes, booking.getPlace(), home);
            addCode(destinationCodes, booking.getOrigin(), home);
        }

        List<CountryTips> countryTips = destinationCodes.stream()
                .map(countries::find)
                .flatMap(Optional::stream)
                .map(TripTipsService::toDto)
                .toList();

        return new TripTips(buildReminders(trip, itinerary, countryTips, home), countryTips);
    }

    private List<String> buildReminders(Trip trip, List<Booking> itinerary,
            List<CountryTips> destinations, Optional<Country> home) {
        List<String> reminders = new ArrayList<>();

        if (itinerary.isEmpty()) {
            reminders.add("Add your flights and hotel and the tips here will follow "
                    + "wherever the trip takes you.");
            return reminders;
        }
        if (destinations.isEmpty()) {
            reminders.add("None of the bookings on this trip have a country yet, so there is "
                    + "nothing to tailor the advice to.");
            return reminders;
        }

        if (destinations.size() > 1) {
            reminders.add("This trip crosses " + destinations.size()
                    + " countries, so check that your phone plan and travel insurance cover "
                    + "all of them.");
        }

        List<String> foreignCurrencies = destinations.stream()
                .map(CountryTips::currency)
                .filter(currency -> currency != null && !currency.equals(trip.getBaseCurrency()))
                .distinct()
                .toList();
        if (!foreignCurrencies.isEmpty()) {
            reminders.add("You will be paying in " + String.join(" and ", foreignCurrencies)
                    + " while this trip totals up in " + trip.getBaseCurrency()
                    + ". Sort out cash or a fee-free card before you go.");
        }

        home.ifPresent(homeCountry -> {
            destinations.stream()
                    .filter(destination -> destination.drivingSide() != null
                            && homeCountry.drivingSide() != null
                            && !destination.drivingSide().equals(homeCountry.drivingSide()))
                    .findFirst()
                    .ifPresent(destination -> reminders.add("They drive on the "
                            + destination.drivingSide() + " in " + destination.countryName()
                            + ", the opposite of home. Mind the kerb when crossing."));

            destinations.stream()
                    .filter(destination -> destination.plugs() != null
                            && homeCountry.plugs() != null
                            && !sharePlugType(destination.plugs(), homeCountry.plugs()))
                    .findFirst()
                    .ifPresent(destination -> reminders.add("Pack an adapter: "
                            + destination.countryName() + " uses plug " + destination.plugs()
                            + " and home uses " + homeCountry.plugs() + "."));
        });

        boolean hasFlight = itinerary.stream()
                .anyMatch(booking -> booking.getType() == BookingType.FLIGHT);
        if (hasFlight) {
            reminders.add("Online check-in normally opens 24 hours before departure, and seats "
                    + "go quickly on full flights.");
        }

        boolean missingLocations = itinerary.stream()
                .anyMatch(booking -> booking.getPlace().isEmpty());
        if (missingLocations) {
            reminders.add("Some bookings have no location yet, so they are missing from the map.");
        }

        destinations.stream()
                .filter(destination -> destination.emergencyNumber() != null)
                .findFirst()
                .ifPresent(destination -> reminders.add("Emergency number in "
                        + destination.countryName() + ": " + destination.emergencyNumber() + "."));

        return reminders;
    }

    /** Plug listings look like "C, F (230V)", so compare the letters rather than the whole text. */
    private static boolean sharePlugType(String left, String right) {
        Set<String> leftTypes = plugTypes(left);
        return plugTypes(right).stream().anyMatch(leftTypes::contains);
    }

    private static Set<String> plugTypes(String plugs) {
        Set<String> types = new LinkedHashSet<>();
        for (String part : plugs.split("[,(]")) {
            String trimmed = part.trim();
            if (trimmed.length() == 1 && Character.isLetter(trimmed.charAt(0))) {
                types.add(trimmed.toUpperCase());
            }
        }
        return types;
    }

    private static void addCode(Set<String> codes, Place place, Optional<Country> home) {
        if (place == null || place.getCountryCode() == null) {
            return;
        }
        // Where you live needs no travel advice.
        if (home.isPresent() && home.get().code().equalsIgnoreCase(place.getCountryCode())) {
            return;
        }
        codes.add(place.getCountryCode().toUpperCase());
    }

    private static CountryTips toDto(Country country) {
        return new CountryTips(country.code(), country.name(), country.currency(),
                country.tipping(), country.plugs(), country.drivingSide(),
                country.emergencyNumber(), country.tips());
    }
}
