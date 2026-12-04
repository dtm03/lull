package com.travelplanner.trip;

import com.travelplanner.booking.Booking;
import com.travelplanner.booking.BookingRepository;
import com.travelplanner.booking.Place;
import com.travelplanner.common.ApiException;
import com.travelplanner.trip.dto.TripDtos.AddMemberRequest;
import com.travelplanner.trip.dto.TripDtos.CreateTripRequest;
import com.travelplanner.trip.dto.TripDtos.TripDto;
import com.travelplanner.trip.dto.TripDtos.TripMemberDto;
import com.travelplanner.trip.dto.TripDtos.UpdateTripRequest;
import com.travelplanner.user.User;
import com.travelplanner.user.UserRepository;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TripService {

    private final TripRepository trips;
    private final TripMemberRepository members;
    private final UserRepository users;
    private final BookingRepository bookings;

    public TripService(TripRepository trips, TripMemberRepository members, UserRepository users,
            BookingRepository bookings) {
        this.trips = trips;
        this.members = members;
        this.users = users;
        this.bookings = bookings;
    }

    /**
     * Loads a trip and works out what the caller is allowed to do with it. Throws when the trip
     * is private and the caller is not a member.
     */
    @Transactional(readOnly = true)
    public TripAccess access(UUID tripId, UUID userId) {
        Trip trip = trips.findById(tripId).orElseThrow(() -> ApiException.notFound("Trip"));
        TripRole role = members.findByTripIdAndUserId(tripId, userId)
                .map(TripMember::getRole)
                .orElse(null);
        if (role == null && trip.getVisibility() == TripVisibility.PRIVATE) {
            // Deliberately a 404 so private trip ids are not discoverable.
            throw ApiException.notFound("Trip");
        }
        return new TripAccess(trip, role);
    }

    @Transactional
    public TripDto create(UUID callerId, CreateTripRequest request) {
        User owner = users.findById(callerId).orElseThrow(() -> ApiException.notFound("User"));
        validateDateRange(request.startDate(), request.endDate());

        Trip trip = new Trip();
        trip.setOwner(owner);
        trip.setTitle(request.title().trim());
        trip.setSummary(request.summary());
        trip.setStartDate(request.startDate());
        trip.setEndDate(request.endDate());
        trip.setCoverImageUrl(request.coverImageUrl());
        if (request.visibility() != null) {
            trip.setVisibility(request.visibility());
        }
        if (request.baseCurrency() != null) {
            trip.setBaseCurrency(request.baseCurrency().toUpperCase(Locale.ROOT));
        }
        trips.save(trip);

        TripMember ownerMembership = new TripMember();
        ownerMembership.setTrip(trip);
        ownerMembership.setUser(owner);
        ownerMembership.setRole(TripRole.OWNER);
        members.save(ownerMembership);

        return TripDto.of(trip, 1, TripRole.OWNER);
    }

    @Transactional(readOnly = true)
    public List<TripDto> listMine(UUID callerId) {
        return trips.findAllForMember(callerId).stream()
                .map(trip -> TripDto.of(trip, members.countByTripId(trip.getId()),
                        members.findByTripIdAndUserId(trip.getId(), callerId)
                                .map(TripMember::getRole)
                                .orElse(null)))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TripDto> discover(int page, int size) {
        return trips.findPublicFeed(PageRequest.of(page, size)).stream()
                .map(trip -> TripDto.of(trip, members.countByTripId(trip.getId()), null))
                .toList();
    }

    @Transactional(readOnly = true)
    public TripDto get(UUID tripId, UUID callerId) {
        TripAccess access = access(tripId, callerId);
        return TripDto.of(access.trip(), members.countByTripId(tripId), access.role());
    }

    @Transactional
    public TripDto update(UUID tripId, UUID callerId, UpdateTripRequest request) {
        Trip trip = access(tripId, callerId).requireRole(TripRole.EDITOR).trip();

        if (request.title() != null) {
            trip.setTitle(request.title().trim());
        }
        if (request.summary() != null) {
            trip.setSummary(request.summary());
        }
        if (request.startDate() != null) {
            trip.setStartDate(request.startDate());
        }
        if (request.endDate() != null) {
            trip.setEndDate(request.endDate());
        }
        if (request.coverImageUrl() != null) {
            trip.setCoverImageUrl(request.coverImageUrl());
        }
        if (request.visibility() != null) {
            trip.setVisibility(request.visibility());
        }
        if (request.baseCurrency() != null) {
            trip.setBaseCurrency(request.baseCurrency().toUpperCase(Locale.ROOT));
        }
        validateDateRange(trip.getStartDate(), trip.getEndDate());
        trips.save(trip);

        return TripDto.of(trip, members.countByTripId(tripId), access(tripId, callerId).role());
    }

    /**
     * Saves a private copy of a public trip (itinerary included) for the caller.
     */
    @Transactional
    public TripDto copy(UUID sourceTripId, UUID callerId) {
        TripAccess access = access(sourceTripId, callerId);
        if (access.role() != null) {
            throw ApiException.conflict("This trip is already in your list");
        }
        if (access.trip().getVisibility() != TripVisibility.PUBLIC) {
            throw ApiException.notFound("Trip");
        }

        User owner = users.findById(callerId).orElseThrow(() -> ApiException.notFound("User"));
        Trip source = access.trip();

        Trip copy = new Trip();
        copy.setOwner(owner);
        String title = source.getTitle();
        copy.setTitle(title.endsWith(" (copy)") ? title : title + " (copy)");
        copy.setSummary(source.getSummary());
        copy.setStartDate(source.getStartDate());
        copy.setEndDate(source.getEndDate());
        copy.setCoverImageUrl(source.getCoverImageUrl());
        copy.setBaseCurrency(source.getBaseCurrency());
        copy.setVisibility(TripVisibility.PRIVATE);
        trips.save(copy);

        TripMember membership = new TripMember();
        membership.setTrip(copy);
        membership.setUser(owner);
        membership.setRole(TripRole.OWNER);
        members.save(membership);

        for (Booking sourceBooking : bookings.findItinerary(sourceTripId)) {
            Booking duplicate = new Booking();
            duplicate.setTrip(copy);
            duplicate.setCreatedBy(callerId);
            duplicate.setType(sourceBooking.getType());
            duplicate.setTitle(sourceBooking.getTitle());
            duplicate.setNotes(sourceBooking.getNotes());
            duplicate.setProvider(sourceBooking.getProvider());
            duplicate.setConfirmationCode(sourceBooking.getConfirmationCode());
            duplicate.setStartsAt(sourceBooking.getStartsAt());
            duplicate.setEndsAt(sourceBooking.getEndsAt());
            duplicate.setTimeZone(sourceBooking.getTimeZone());
            duplicate.setAddress(sourceBooking.getAddress());
            duplicate.setPlace(clonePlace(sourceBooking.getPlace()));
            duplicate.setOrigin(clonePlace(sourceBooking.getOrigin()));
            duplicate.setCarrierCode(sourceBooking.getCarrierCode());
            duplicate.setVehicleNumber(sourceBooking.getVehicleNumber());
            duplicate.setSeat(sourceBooking.getSeat());
            duplicate.setBookingClass(sourceBooking.getBookingClass());
            duplicate.setPriceAmount(sourceBooking.getPriceAmount());
            duplicate.setPriceCurrency(sourceBooking.getPriceCurrency());
            duplicate.setSource(sourceBooking.getSource());
            bookings.save(duplicate);
        }

        return TripDto.of(copy, 1, TripRole.OWNER);
    }

    @Transactional
    public void delete(UUID tripId, UUID callerId) {
        Trip trip = access(tripId, callerId).requireRole(TripRole.OWNER).trip();
        trips.delete(trip);
    }

    @Transactional(readOnly = true)
    public List<TripMemberDto> listMembers(UUID tripId, UUID callerId) {
        access(tripId, callerId);
        return members.findMembersWithUsers(tripId).stream().map(TripMemberDto::from).toList();
    }

    @Transactional
    public TripMemberDto addMember(UUID tripId, UUID callerId, AddMemberRequest request) {
        Trip trip = access(tripId, callerId).requireRole(TripRole.OWNER).trip();
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        User invitee = users.findByEmail(email).orElseThrow(() -> ApiException.notFound(
                "No traveller signed up with " + email));

        if (members.findByTripIdAndUserId(tripId, invitee.getId()).isPresent()) {
            throw ApiException.conflict("That person is already on this trip");
        }

        TripMember member = new TripMember();
        member.setTrip(trip);
        member.setUser(invitee);
        member.setRole(request.role() == null ? TripRole.EDITOR : request.role());
        members.save(member);
        return TripMemberDto.from(member);
    }

    @Transactional
    public void removeMember(UUID tripId, UUID callerId, UUID memberUserId) {
        access(tripId, callerId).requireRole(TripRole.OWNER);
        TripMember member = members.findByTripIdAndUserId(tripId, memberUserId)
                .orElseThrow(() -> ApiException.notFound("Trip member"));
        if (member.getRole() == TripRole.OWNER) {
            throw ApiException.badRequest("The trip owner cannot be removed");
        }
        members.delete(member);
    }

    private static Place clonePlace(Place from) {
        if (from == null || from.isEmpty()) {
            return new Place();
        }
        return new Place(from.getName(), from.getCity(), from.getCountryCode(), from.getLatitude(),
                from.getLongitude(), from.getIataCode());
    }

    private static void validateDateRange(java.time.LocalDate start, java.time.LocalDate end) {
        if (start != null && end != null && end.isBefore(start)) {
            throw ApiException.badRequest("The end date cannot be before the start date");
        }
    }
}
