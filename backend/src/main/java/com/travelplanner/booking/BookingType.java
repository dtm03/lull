package com.travelplanner.booking;

public enum BookingType {
    FLIGHT,
    TRAIN,
    HOTEL,
    ACTIVITY,
    RESTAURANT,
    TRANSPORT,
    OTHER;

    /** Transport legs have a departure and an arrival side; everything else has one location. */
    public boolean isTransport() {
        return this == FLIGHT || this == TRAIN || this == TRANSPORT;
    }

    /** Types that can be reviewed and rated. */
    public boolean isReviewable() {
        return this == ACTIVITY || this == RESTAURANT || this == HOTEL;
    }
}
