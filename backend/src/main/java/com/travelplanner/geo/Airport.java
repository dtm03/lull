package com.travelplanner.geo;

public record Airport(String iata, String city, String countryCode, double latitude,
        double longitude, String name) {}
