package com.travelplanner.trip;

public enum TripVisibility {
    /** Only trip members can see it. */
    PRIVATE,
    /** Anyone who knows the trip id can open it, but it is not listed anywhere. */
    UNLISTED,
    /** Listed in the public discover feed. */
    PUBLIC
}
