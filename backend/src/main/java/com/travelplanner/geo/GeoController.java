package com.travelplanner.geo;

import com.travelplanner.booking.dto.BookingDtos.PlaceDto;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Place lookup for the manual booking form, so a hand-typed stop still lands on the map.
 * Backed by the bundled reference data, which means no third-party geocoding service.
 */
@RestController
public class GeoController {

    private final AirportDirectory airports;

    public GeoController(AirportDirectory airports) {
        this.airports = airports;
    }

    @GetMapping("/api/geo/places")
    public List<PlaceDto> search(@RequestParam("q") String query,
            @RequestParam(defaultValue = "8") int limit) {
        return airports.search(query, Math.min(limit, 25)).stream()
                .map(airport -> new PlaceDto(airport.name(), airport.city(),
                        airport.countryCode(), airport.latitude(), airport.longitude(),
                        airport.iata()))
                .toList();
    }
}
