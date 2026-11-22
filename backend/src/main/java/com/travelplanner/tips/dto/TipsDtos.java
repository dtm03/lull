package com.travelplanner.tips.dto;

import java.util.List;

public final class TipsDtos {

    private TipsDtos() {}

    public record CountryTips(String countryCode, String countryName, String currency,
            String tipping, String plugs, String drivingSide, String emergencyNumber,
            List<String> tips) {}

    /**
     * @param reminders advice worked out from this particular trip, such as needing a plug
     *                  adapter or a different currency from home
     * @param countries per-destination reference facts
     */
    public record TripTips(List<String> reminders, List<CountryTips> countries) {}
}
