package com.travelplanner.trip;

import com.travelplanner.common.ApiException;

/**
 * The result of an access check on a trip.
 *
 * @param trip the trip itself
 * @param role the caller's role, or {@code null} when they are only looking at a
 *             public/unlisted trip they are not a member of
 */
public record TripAccess(Trip trip, TripRole role) {

    public boolean isMember() {
        return role != null;
    }

    public TripAccess requireRole(TripRole required) {
        if (role == null || !role.atLeast(required)) {
            throw ApiException.forbidden("You need " + required + " rights on this trip");
        }
        return this;
    }
}
