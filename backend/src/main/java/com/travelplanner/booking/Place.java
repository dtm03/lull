package com.travelplanner.booking;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A location attached to a booking, reused for both the origin and destination side. */
@Embeddable
@Getter
@Setter
@NoArgsConstructor
public class Place {

    @Column(name = "place_name")
    private String name;

    private String city;

    @Column(name = "country_code", length = 2)
    private String countryCode;

    private Double latitude;

    private Double longitude;

    @Column(name = "iata_code", length = 8)
    private String iataCode;

    public Place(String name, String city, String countryCode, Double latitude, Double longitude,
            String iataCode) {
        this.name = name;
        this.city = city;
        this.countryCode = countryCode;
        this.latitude = latitude;
        this.longitude = longitude;
        this.iataCode = iataCode;
    }

    public boolean isEmpty() {
        return name == null && city == null && countryCode == null && latitude == null
                && iataCode == null;
    }

    public boolean hasCoordinates() {
        return latitude != null && longitude != null;
    }

    /** The best human-readable label available, e.g. "Barcelona" or "Hotel Arts, Barcelona". */
    public String label() {
        if (name != null && city != null && !name.equalsIgnoreCase(city)) {
            return name + ", " + city;
        }
        if (name != null) {
            return name;
        }
        return city != null ? city : iataCode;
    }
}
