package com.travelplanner.trip;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TripRepository extends JpaRepository<Trip, UUID> {

    @Query("""
            select t from Trip t
            join fetch t.owner
            where exists (select 1 from TripMember m where m.trip = t and m.user.id = :userId)
            order by t.startDate desc nulls last, t.createdAt desc
            """)
    List<Trip> findAllForMember(@Param("userId") UUID userId);

    @Query("""
            select t from Trip t
            join fetch t.owner
            where t.visibility = com.travelplanner.trip.TripVisibility.PUBLIC
            order by t.startDate desc nulls last, t.createdAt desc
            """)
    List<Trip> findPublicFeed(Pageable pageable);

    @Query("""
            select t from Trip t
            join fetch t.owner
            where t.visibility = com.travelplanner.trip.TripVisibility.PUBLIC
              and t.owner.id = :ownerId
            order by t.startDate desc nulls last, t.createdAt desc
            """)
    List<Trip> findPublicTripsOfUser(@Param("ownerId") UUID ownerId);
}
