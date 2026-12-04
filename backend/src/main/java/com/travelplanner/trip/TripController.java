package com.travelplanner.trip;

import com.travelplanner.auth.AuthUser;
import com.travelplanner.trip.dto.TripDtos.AddMemberRequest;
import com.travelplanner.trip.dto.TripDtos.CreateTripRequest;
import com.travelplanner.trip.dto.TripDtos.TripDto;
import com.travelplanner.trip.dto.TripDtos.TripMemberDto;
import com.travelplanner.trip.dto.TripDtos.UpdateTripRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trips")
public class TripController {

    private final TripService tripService;

    public TripController(TripService tripService) {
        this.tripService = tripService;
    }

    @GetMapping
    public List<TripDto> myTrips(AuthUser caller) {
        return tripService.listMine(caller.id());
    }

    @GetMapping("/discover")
    public List<TripDto> discover(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return tripService.discover(page, Math.min(size, 50));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TripDto create(AuthUser caller, @Valid @RequestBody CreateTripRequest request) {
        return tripService.create(caller.id(), request);
    }

    @GetMapping("/{tripId}")
    public TripDto get(AuthUser caller, @PathVariable UUID tripId) {
        return tripService.get(tripId, caller.id());
    }

    @PatchMapping("/{tripId}")
    public TripDto update(AuthUser caller, @PathVariable UUID tripId,
            @Valid @RequestBody UpdateTripRequest request) {
        return tripService.update(tripId, caller.id(), request);
    }

    @DeleteMapping("/{tripId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(AuthUser caller, @PathVariable UUID tripId) {
        tripService.delete(tripId, caller.id());
    }

    @PostMapping("/{tripId}/copy")
    @ResponseStatus(HttpStatus.CREATED)
    public TripDto copy(AuthUser caller, @PathVariable UUID tripId) {
        return tripService.copy(tripId, caller.id());
    }

    @GetMapping("/{tripId}/members")
    public List<TripMemberDto> members(AuthUser caller, @PathVariable UUID tripId) {
        return tripService.listMembers(tripId, caller.id());
    }

    @PostMapping("/{tripId}/members")
    @ResponseStatus(HttpStatus.CREATED)
    public TripMemberDto addMember(AuthUser caller, @PathVariable UUID tripId,
            @Valid @RequestBody AddMemberRequest request) {
        return tripService.addMember(tripId, caller.id(), request);
    }

    @DeleteMapping("/{tripId}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(AuthUser caller, @PathVariable UUID tripId,
            @PathVariable UUID userId) {
        tripService.removeMember(tripId, caller.id(), userId);
    }
}
