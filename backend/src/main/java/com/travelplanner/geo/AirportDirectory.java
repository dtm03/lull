package com.travelplanner.geo;

import jakarta.annotation.PostConstruct;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/** In-memory IATA code lookup, loaded once from {@code geo/airports.tsv}. */
@Component
public class AirportDirectory {

    private static final Logger log = LoggerFactory.getLogger(AirportDirectory.class);

    private final Map<String, Airport> byIata = new HashMap<>();

    @PostConstruct
    public void load() {
        ClassPathResource resource = new ClassPathResource("geo/airports.tsv");
        try (InputStream in = resource.getInputStream();
                BufferedReader reader =
                        new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank() || line.startsWith("#")) {
                    continue;
                }
                String[] parts = line.split("\t");
                if (parts.length < 6) {
                    continue;
                }
                Airport airport = new Airport(parts[0].trim(), parts[1].trim(), parts[2].trim(),
                        Double.parseDouble(parts[3].trim()), Double.parseDouble(parts[4].trim()),
                        parts[5].trim());
                byIata.put(airport.iata(), airport);
            }
        } catch (IOException | NumberFormatException e) {
            throw new IllegalStateException("Could not load airport reference data", e);
        }
        log.info("Loaded {} airports", byIata.size());
    }

    public Optional<Airport> find(String iata) {
        if (iata == null || iata.length() != 3) {
            return Optional.empty();
        }
        return Optional.ofNullable(byIata.get(iata.toUpperCase(Locale.ROOT)));
    }

    public boolean isKnownCode(String candidate) {
        return find(candidate).isPresent();
    }

    /**
     * Type-ahead search over codes, cities and airport names. Exact code matches come first,
     * then cities that start with the query, so typing "bar" offers Barcelona before Bahrain.
     */
    public List<Airport> search(String query, int limit) {
        String needle = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        if (needle.isEmpty()) {
            return List.of();
        }
        return byIata.values().stream()
                .filter(airport -> matches(airport, needle))
                .sorted(Comparator
                        .comparing((Airport airport) -> !airport.iata().equalsIgnoreCase(needle))
                        .thenComparing(airport ->
                                !airport.city().toLowerCase(Locale.ROOT).startsWith(needle))
                        .thenComparing(Airport::city))
                .limit(limit)
                .toList();
    }

    private static boolean matches(Airport airport, String needle) {
        return airport.iata().toLowerCase(Locale.ROOT).startsWith(needle)
                || airport.city().toLowerCase(Locale.ROOT).contains(needle)
                || airport.name().toLowerCase(Locale.ROOT).contains(needle);
    }

    /**
     * Looks for any city this directory knows about inside free text. Hotel and activity
     * confirmations rarely carry an airport code, but they almost always name the city.
     * The longest match wins so "New York" is preferred over a stray "York".
     */
    public Optional<Airport> findCityMentionedIn(String text) {
        String haystack = text.toLowerCase(Locale.ROOT);
        return byIata.values().stream()
                .filter(airport -> containsWord(haystack, airport.city().toLowerCase(Locale.ROOT)))
                .max(Comparator.comparingInt(airport -> airport.city().length()));
    }

    private static boolean containsWord(String haystack, String needle) {
        int from = 0;
        while (true) {
            int at = haystack.indexOf(needle, from);
            if (at < 0) {
                return false;
            }
            boolean startOk = at == 0 || !Character.isLetter(haystack.charAt(at - 1));
            int end = at + needle.length();
            boolean endOk = end >= haystack.length() || !Character.isLetter(haystack.charAt(end));
            if (startOk && endOk) {
                return true;
            }
            from = at + 1;
        }
    }
}
