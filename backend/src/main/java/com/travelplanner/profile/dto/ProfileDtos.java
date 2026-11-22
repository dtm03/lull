package com.travelplanner.profile.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class ProfileDtos {

    private ProfileDtos() {}

    public record VisitedCountry(String code, String name, long cityCount, long bookingCount,
            LocalDate firstVisit) {}

    /** A place on the globe map, with enough detail to drop a pin. */
    public record VisitedCity(String city, String countryCode, String countryName,
            Double latitude, Double longitude, long visits, LocalDate firstVisit) {}

    /**
     * @param spendByCurrency booking prices summed per currency, since no exchange rates are
     *                        applied until the user sets them on a trip
     */
    public record ProfileStats(
            long tripCount, long bookingCount, long countryCount, long cityCount,
            List<VisitedCountry> countries, List<VisitedCity> cities,
            Map<String, BigDecimal> spendByCurrency) {}
}
