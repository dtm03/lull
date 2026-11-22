package com.travelplanner.importing;

import com.travelplanner.booking.BookingType;
import com.travelplanner.booking.Place;
import com.travelplanner.geo.Airport;
import com.travelplanner.geo.AirportDirectory;
import com.travelplanner.importing.TextDates.Found;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * Reads flights, hotel stays, restaurant bookings and activity tickets out of confirmation text
 * using pattern matching.
 *
 * <p>The parser is deliberately conservative: when a signal is missing it says so through
 * {@link ParsedBooking#warnings()} and lowers the confidence instead of inventing a value, which
 * is what makes the user-facing confirmation step meaningful.
 */
@Component
public class RuleBasedTicketParser implements TicketParser {

    private static final Pattern AIRPORT_PAIR = Pattern.compile(
            "\\b([A-Z]{3})\\b\\s{0,3}(?:-+>|→|–|—|-|/|to|nach|bis)\\s{0,3}\\b([A-Z]{3})\\b");
    private static final Pattern PARENTHESIZED_CODE = Pattern.compile("\\(([A-Z]{3})\\)");
    private static final Pattern BARE_CODE = Pattern.compile("\\b([A-Z]{3})\\b");
    private static final Pattern FLIGHT_NUMBER =
            Pattern.compile("\\b([A-Z]{2}|[A-Z]\\d|\\d[A-Z])\\s?(\\d{2,4})\\b");
    private static final Pattern CONFIRMATION_CODE = Pattern.compile(
            "(?:booking\\s*(?:reference|ref\\.?|number|code|id)|confirmation\\s*(?:number|code|no\\.?|id)?"
                    + "|reservation\\s*(?:number|code|id)|buchungs(?:nummer|code|referenz)"
                    + "|bestellnummer|pnr|record\\s*locator)\\s*[:#]?\\s*([A-Z0-9]{5,12})\\b",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern SEAT = Pattern.compile(
            "(?:seat|sitzplatz|platz)\\s*[:#]?\\s*(\\d{1,2}\\s?[A-K])\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern PRICE_CURRENCY_FIRST = Pattern.compile(
            "(EUR|USD|GBP|CHF|JPY|AUD|CAD|SEK|NOK|DKK|PLN|CZK|HUF|TRY|THB|AED|MXN|BRL|ZAR|SGD|HKD|NZD"
                    + "|\\u20ac|\\$|\\u00a3|\\u00a5)\\s?([0-9][0-9.,]{0,12}[0-9])");
    private static final Pattern PRICE_CURRENCY_LAST = Pattern.compile(
            "([0-9][0-9.,]{0,12}[0-9])\\s?(EUR|USD|GBP|CHF|JPY|AUD|CAD|SEK|NOK|DKK|PLN|CZK|HUF|TRY"
                    + "|THB|AED|MXN|BRL|ZAR|SGD|HKD|NZD|\\u20ac|\\$|\\u00a3|\\u00a5)");
    private static final Pattern NIGHTS =
            Pattern.compile("(\\d{1,2})\\s*(?:nights?|n\\u00e4chte|nacht)", Pattern.CASE_INSENSITIVE);

    private static final Map<String, String> CURRENCY_SYMBOLS =
            Map.of("\u20ac", "EUR", "$", "USD", "\u00a3", "GBP", "\u00a5", "JPY");

    private static final Map<String, String> AIRLINES = Map.ofEntries(
            Map.entry("LH", "Lufthansa"), Map.entry("EW", "Eurowings"),
            Map.entry("DE", "Condor"), Map.entry("BA", "British Airways"),
            Map.entry("AF", "Air France"), Map.entry("KL", "KLM"), Map.entry("IB", "Iberia"),
            Map.entry("VY", "Vueling"), Map.entry("FR", "Ryanair"), Map.entry("U2", "easyJet"),
            Map.entry("W6", "Wizz Air"), Map.entry("LX", "Swiss"), Map.entry("OS", "Austrian"),
            Map.entry("SN", "Brussels Airlines"), Map.entry("TP", "TAP Air Portugal"),
            Map.entry("SK", "SAS"), Map.entry("AY", "Finnair"), Map.entry("DY", "Norwegian"),
            Map.entry("TK", "Turkish Airlines"), Map.entry("EK", "Emirates"),
            Map.entry("QR", "Qatar Airways"), Map.entry("EY", "Etihad"),
            Map.entry("SQ", "Singapore Airlines"), Map.entry("CX", "Cathay Pacific"),
            Map.entry("JL", "Japan Airlines"), Map.entry("NH", "ANA"),
            Map.entry("AA", "American Airlines"), Map.entry("DL", "Delta"),
            Map.entry("UA", "United"), Map.entry("AC", "Air Canada"), Map.entry("QF", "Qantas"),
            Map.entry("NZ", "Air New Zealand"), Map.entry("ET", "Ethiopian Airlines"),
            Map.entry("MS", "EgyptAir"), Map.entry("AT", "Royal Air Maroc"),
            Map.entry("AZ", "ITA Airways"), Map.entry("A3", "Aegean"));

    private static final List<String> HOTEL_WORDS =
            List.of("check-in", "check in", "checkin", "check-out", "anreise", "abreise",
                    "hotel", "hostel", "guesthouse", "apartment", "resort", "booking.com",
                    "airbnb", "zimmer", "room type", "nights", "n\u00e4chte");
    private static final List<String> RESTAURANT_WORDS =
            List.of("restaurant", "table for", "tisch f\u00fcr", "reservierung", "dinner",
                    "lunch", "opentable", "thefork", "covers");
    private static final List<String> ACTIVITY_WORDS =
            List.of("admission", "ticket", "museum", "guided tour", "tour", "getyourguide",
                    "viator", "eintritt", "f\u00fchrung", "experience", "attraction");
    private static final List<String> TRAIN_WORDS =
            List.of("deutsche bahn", "bahn.de", "ice ", "eurostar", "sncf", "trenitalia", "renfe",
                    "railjack", "railjet", "thalys", "amtrak", "zug", "train");
    private static final List<String> FLIGHT_WORDS =
            List.of("boarding pass", "flight", "flug", "airline", "gate", "terminal", "pnr",
                    "baggage", "e-ticket", "eticket", "departure", "abflug");

    private final AirportDirectory airports;

    public RuleBasedTicketParser(AirportDirectory airports) {
        this.airports = airports;
    }

    @Override
    public List<ParsedBooking> parse(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        String normalized = normalize(text);
        String lower = normalized.toLowerCase(Locale.ROOT);

        List<ParsedBooking> flights = parseTransport(normalized, lower);
        if (!flights.isEmpty()) {
            return flights;
        }
        return List.of(parseSingleLocationBooking(normalized, lower));
    }

    // --- transport -------------------------------------------------------------------------

    private List<ParsedBooking> parseTransport(String text, String lower) {
        List<String[]> legs = findAirportLegs(text);
        if (legs.isEmpty()) {
            return List.of();
        }
        boolean looksLikeTrain = containsAny(lower, TRAIN_WORDS) && !containsAny(lower, FLIGHT_WORDS);
        BookingType type = looksLikeTrain ? BookingType.TRAIN : BookingType.FLIGHT;

        List<Found<LocalDate>> dates = TextDates.findDates(text);
        List<Found<LocalTime>> times = TextDates.findTimes(text);
        List<String[]> flightNumbers = findFlightNumbers(text);
        String confirmation = firstGroup(CONFIRMATION_CODE, text);
        Price price = findPrice(text);
        String seat = firstGroup(SEAT, text);

        List<ParsedBooking> bookings = new ArrayList<>();
        for (int leg = 0; leg < legs.size(); leg++) {
            String[] pair = legs.get(leg);
            Optional<Airport> from = airports.find(pair[0]);
            Optional<Airport> to = airports.find(pair[1]);

            ParsedBooking.Builder builder = ParsedBooking.builder(type)
                    .origin(from.map(RuleBasedTicketParser::toPlace).orElseGet(Place::new))
                    .place(to.map(RuleBasedTicketParser::toPlace).orElseGet(Place::new))
                    .confirmationCode(confirmation);

            if (leg < flightNumbers.size()) {
                String carrier = flightNumbers.get(leg)[0];
                builder.carrierCode(carrier)
                        .vehicleNumber(carrier + flightNumbers.get(leg)[1])
                        .provider(AIRLINES.getOrDefault(carrier, carrier));
            }
            // One date per leg when the document lists several, otherwise reuse the only one.
            if (!dates.isEmpty()) {
                Found<LocalDate> date = dates.get(Math.min(leg, dates.size() - 1));
                builder.startsAt(TextDates.withNearbyTime(date, times, 120));
            }
            if (leg == 0) {
                builder.seat(seat);
                if (price != null) {
                    builder.price(price.amount(), price.currency());
                }
            }
            builder.title(transportTitle(pair, from, to));
            if (legs.size() > 1 && dates.size() < legs.size()) {
                builder.warn("Several legs were found but only one date, so check the dates");
            }
            bookings.add(builder.build());
        }
        return bookings;
    }

    private static String transportTitle(String[] pair, Optional<Airport> from,
            Optional<Airport> to) {
        String fromLabel = from.map(Airport::city).orElse(pair[0]);
        String toLabel = to.map(Airport::city).orElse(pair[1]);
        return fromLabel + " \u2192 " + toLabel;
    }

    /**
     * Finds departure/arrival airport pairs. Explicit "FRA - BCN" notation is trusted first;
     * failing that, the codes are read in the order they appear and paired up, which is how
     * most itinerary tables are laid out.
     */
    private List<String[]> findAirportLegs(String text) {
        List<String[]> legs = new ArrayList<>();
        Matcher pairMatcher = AIRPORT_PAIR.matcher(text);
        while (pairMatcher.find()) {
            String from = pairMatcher.group(1);
            String to = pairMatcher.group(2);
            if (airports.isKnownCode(from) && airports.isKnownCode(to) && !from.equals(to)) {
                legs.add(new String[] {from, to});
            }
        }
        if (!legs.isEmpty()) {
            return legs;
        }

        List<String> codes = orderedCodes(PARENTHESIZED_CODE, text);
        if (codes.size() < 2) {
            codes = orderedCodes(BARE_CODE, text);
        }
        for (int i = 0; i + 1 < codes.size(); i += 2) {
            legs.add(new String[] {codes.get(i), codes.get(i + 1)});
        }
        return legs;
    }

    private List<String> orderedCodes(Pattern pattern, String text) {
        List<String> codes = new ArrayList<>();
        Matcher matcher = pattern.matcher(text);
        while (matcher.find()) {
            String code = matcher.group(1);
            if (airports.isKnownCode(code)
                    && (codes.isEmpty() || !codes.getLast().equals(code))) {
                codes.add(code);
            }
        }
        return codes;
    }

    private List<String[]> findFlightNumbers(String text) {
        Set<String> seen = new LinkedHashSet<>();
        List<String[]> numbers = new ArrayList<>();
        Matcher matcher = FLIGHT_NUMBER.matcher(text);
        while (matcher.find()) {
            String carrier = matcher.group(1);
            String digits = matcher.group(2);
            // A known airport code is never an airline code, and vice versa.
            if (airports.isKnownCode(carrier) || !seen.add(carrier + digits)) {
                continue;
            }
            numbers.add(new String[] {carrier, digits});
        }
        return numbers;
    }

    // --- hotels, restaurants, activities ---------------------------------------------------

    private ParsedBooking parseSingleLocationBooking(String text, String lower) {
        BookingType type = classify(lower);
        ParsedBooking.Builder builder = ParsedBooking.builder(type)
                .confirmationCode(firstGroup(CONFIRMATION_CODE, text));

        Price price = findPrice(text);
        if (price != null) {
            builder.price(price.amount(), price.currency());
        }

        Optional<LocalDate> checkIn =
                TextDates.labelled(text, "check[\\s-]?in|anreise|arrival|ankunft|from");
        Optional<LocalDate> checkOut =
                TextDates.labelled(text, "check[\\s-]?out|abreise|departure|until|bis");
        List<Found<LocalDate>> dates = TextDates.findDates(text);
        List<Found<LocalTime>> times = TextDates.findTimes(text);

        if (checkIn.isPresent()) {
            builder.startsAt(checkIn.get().atTime(15, 0));
            checkOut.ifPresent(date -> builder.endsAt(date.atTime(11, 0)));
        } else if (!dates.isEmpty()) {
            builder.startsAt(TextDates.withNearbyTime(dates.getFirst(), times, 120));
            if (dates.size() > 1 && type == BookingType.HOTEL) {
                builder.endsAt(dates.get(1).value().atTime(11, 0));
            }
        }

        if (type == BookingType.HOTEL && checkOut.isEmpty()) {
            String nights = firstGroup(NIGHTS, text);
            if (nights != null && checkIn.isPresent()) {
                builder.endsAt(checkIn.get().plusDays(Long.parseLong(nights)).atTime(11, 0));
            }
        }

        String venue = findVenueName(text, type);
        Optional<Airport> cityMatch = airports.findCityMentionedIn(text);
        Place place = cityMatch.map(RuleBasedTicketParser::toPlace).orElseGet(Place::new);
        // The airport entry only gave us the city; the venue is the interesting part.
        place.setName(venue != null ? venue : place.getCity());
        place.setIataCode(null);
        builder.place(place);

        builder.title(venue != null ? venue : defaultTitle(type, place.getCity()));
        if (cityMatch.isEmpty()) {
            builder.warn("Could not work out the city, so the trip suggestion may be off");
        }
        return builder.build();
    }

    private BookingType classify(String lower) {
        if (containsAny(lower, HOTEL_WORDS)) {
            return BookingType.HOTEL;
        }
        if (containsAny(lower, RESTAURANT_WORDS)) {
            return BookingType.RESTAURANT;
        }
        if (containsAny(lower, ACTIVITY_WORDS)) {
            return BookingType.ACTIVITY;
        }
        return BookingType.OTHER;
    }

    /** Picks the line most likely to be the venue name: short, title-ish, near the top. */
    private String findVenueName(String text, BookingType type) {
        List<String> keywords = switch (type) {
            case HOTEL -> List.of("hotel", "hostel", "resort", "apartment", "guesthouse", "inn",
                    "b&b", "lodge", "villa");
            case RESTAURANT -> List.of("restaurant", "bar", "bistro", "trattoria", "osteria",
                    "cafe", "caf\u00e9", "brasserie");
            case ACTIVITY -> List.of("museum", "tour", "park", "gallery", "palace", "castle",
                    "cathedral", "experience");
            default -> List.of();
        };
        for (String line : text.split("\n")) {
            String trimmed = line.trim();
            if (trimmed.length() < 3 || trimmed.length() > 70) {
                continue;
            }
            String lowerLine = trimmed.toLowerCase(Locale.ROOT);
            boolean mentionsKeyword = keywords.stream().anyMatch(lowerLine::contains);
            boolean isLabelLine = lowerLine.matches(".*(check|booking|confirmation|total|address"
                    + "|phone|email|guest|reservation)\\b.*");
            if (mentionsKeyword && !isLabelLine) {
                return trimmed.replaceAll("\\s{2,}", " ");
            }
        }
        return null;
    }

    private static String defaultTitle(BookingType type, String city) {
        String base = switch (type) {
            case HOTEL -> "Hotel stay";
            case RESTAURANT -> "Restaurant booking";
            case ACTIVITY -> "Activity";
            default -> "Imported booking";
        };
        return city == null ? base : base + " in " + city;
    }

    // --- shared helpers --------------------------------------------------------------------

    private record Price(BigDecimal amount, String currency) {}

    private Price findPrice(String text) {
        Matcher first = PRICE_CURRENCY_FIRST.matcher(text);
        if (first.find()) {
            return toPrice(first.group(2), first.group(1));
        }
        Matcher last = PRICE_CURRENCY_LAST.matcher(text);
        if (last.find()) {
            return toPrice(last.group(1), last.group(2));
        }
        return null;
    }

    private static Price toPrice(String rawAmount, String rawCurrency) {
        BigDecimal amount = parseAmount(rawAmount);
        if (amount == null) {
            return null;
        }
        String currency = CURRENCY_SYMBOLS.getOrDefault(rawCurrency,
                rawCurrency.toUpperCase(Locale.ROOT));
        return new Price(amount, currency);
    }

    /**
     * Reads an amount written in either European or Anglo notation.
     *
     * <p>When both separators appear the later one is the decimal point, so "1.234,56" and
     * "1,234.56" both give 1234.56. With only one separator it is a decimal point when exactly
     * two digits follow it, and a thousands separator otherwise.
     */
    static BigDecimal parseAmount(String raw) {
        String cleaned = raw.trim();
        int lastDot = cleaned.lastIndexOf('.');
        int lastComma = cleaned.lastIndexOf(',');

        if (lastDot >= 0 && lastComma >= 0) {
            char grouping = lastDot > lastComma ? ',' : '.';
            char decimal = lastDot > lastComma ? '.' : ',';
            cleaned = cleaned.replace(String.valueOf(grouping), "").replace(decimal, '.');
        } else {
            int separator = Math.max(lastDot, lastComma);
            if (separator >= 0) {
                boolean isDecimalPoint = cleaned.length() - separator == 3;
                cleaned = isDecimalPoint
                        ? cleaned.substring(0, separator) + '.' + cleaned.substring(separator + 1)
                        : cleaned.substring(0, separator) + cleaned.substring(separator + 1);
            }
        }

        try {
            return new BigDecimal(cleaned);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static Place toPlace(Airport airport) {
        return new Place(airport.name(), airport.city(), airport.countryCode(), airport.latitude(),
                airport.longitude(), airport.iata());
    }

    private static String firstGroup(Pattern pattern, String text) {
        Matcher matcher = pattern.matcher(text);
        return matcher.find() ? matcher.group(1).trim() : null;
    }

    private static boolean containsAny(String lower, List<String> needles) {
        return needles.stream().anyMatch(lower::contains);
    }

    private static String normalize(String text) {
        return text.replace('\r', '\n')
                .replaceAll("[\\u00a0\\t]+", " ")
                .replaceAll(" {2,}", "  ")
                .replaceAll("\n{3,}", "\n\n");
    }
}
