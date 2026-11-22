package com.travelplanner.geo;

import java.util.List;

/**
 * Reference data for a country, used both for display names and for the practical travel tips
 * shown inside a trip.
 *
 * @param tips short, country-specific reminders such as haggling customs or water safety
 */
public record Country(String code, String name, String currency, String tipping, String plugs,
        String drivingSide, String emergencyNumber, List<String> tips) {}
