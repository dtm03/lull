package com.travelplanner.booking;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, UUID> {

    @Query("""
            select b from Booking b
            where b.trip.id = :tripId
            order by b.startsAt nulls last, b.createdAt
            """)
    List<Booking> findItinerary(@Param("tripId") UUID tripId);

    /** Imported bookings that have not been filed into a trip yet. */
    @Query("""
            select b from Booking b
            where b.createdBy = :userId and b.trip is null
            order by b.createdAt desc
            """)
    List<Booking> findInbox(@Param("userId") UUID userId);

    List<Booking> findByDocumentId(UUID documentId);

    @Query("""
            select b from Booking b
            where b.trip.id in :tripIds
            order by b.startsAt nulls last
            """)
    List<Booking> findForTrips(@Param("tripIds") List<UUID> tripIds);

    long countByTripId(UUID tripId);
}
