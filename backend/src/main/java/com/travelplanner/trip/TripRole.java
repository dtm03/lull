package com.travelplanner.trip;

public enum TripRole {
    VIEWER,
    EDITOR,
    OWNER;

    /** Roles are ordered least to most privileged, so ordinals can be compared. */
    public boolean atLeast(TripRole required) {
        return ordinal() >= required.ordinal();
    }
}
