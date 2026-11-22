package com.travelplanner.geo;

import jakarta.annotation.PostConstruct;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/** In-memory country reference data, loaded once from {@code geo/countries.tsv}. */
@Component
public class CountryDirectory {

    private static final Logger log = LoggerFactory.getLogger(CountryDirectory.class);

    private final Map<String, Country> byCode = new HashMap<>();

    @PostConstruct
    public void load() {
        ClassPathResource resource = new ClassPathResource("geo/countries.tsv");
        try (InputStream in = resource.getInputStream();
                BufferedReader reader =
                        new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank() || line.startsWith("#")) {
                    continue;
                }
                // -1 keeps trailing empty columns, since the tips column is often absent.
                String[] parts = line.split("\t", -1);
                if (parts.length < 7) {
                    continue;
                }
                List<String> tips = parts.length > 7 && !parts[7].isBlank()
                        ? Arrays.stream(parts[7].split(";")).map(String::trim).toList()
                        : List.of();
                Country country = new Country(parts[0].trim(), parts[1].trim(), parts[2].trim(),
                        blankToNull(parts[3]), blankToNull(parts[4]), blankToNull(parts[5]),
                        blankToNull(parts[6]), tips);
                byCode.put(country.code(), country);
            }
        } catch (IOException e) {
            throw new IllegalStateException("Could not load country reference data", e);
        }
        log.info("Loaded {} countries", byCode.size());
    }

    public Optional<Country> find(String code) {
        if (code == null || code.length() != 2) {
            return Optional.empty();
        }
        return Optional.ofNullable(byCode.get(code.toUpperCase(Locale.ROOT)));
    }

    /** Falls back to the raw code so unknown countries still render something sensible. */
    public String nameOf(String code) {
        return find(code).map(Country::name).orElse(code);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
