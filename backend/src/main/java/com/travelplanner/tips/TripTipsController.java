package com.travelplanner.tips;

import com.travelplanner.auth.AuthUser;
import com.travelplanner.tips.dto.TipsDtos.TripTips;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TripTipsController {

    private final TripTipsService tips;

    public TripTipsController(TripTipsService tips) {
        this.tips = tips;
    }

    @GetMapping("/api/trips/{tripId}/tips")
    public TripTips forTrip(AuthUser caller, @PathVariable UUID tripId) {
        return tips.forTrip(tripId, caller.id());
    }
}
