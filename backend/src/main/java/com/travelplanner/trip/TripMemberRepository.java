package com.travelplanner.trip;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TripMemberRepository extends JpaRepository<TripMember, UUID> {

    Optional<TripMember> findByTripIdAndUserId(UUID tripId, UUID userId);

    long countByTripId(UUID tripId);

    @Query("""
            select m from TripMember m
            join fetch m.user
            where m.trip.id = :tripId
            order by m.role desc, m.joinedAt
            """)
    List<TripMember> findMembersWithUsers(@Param("tripId") UUID tripId);

    @Query("select m.trip.id from TripMember m where m.user.id = :userId")
    List<UUID> findTripIdsForUser(@Param("userId") UUID userId);
}
