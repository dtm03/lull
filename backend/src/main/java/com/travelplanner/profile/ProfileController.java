package com.travelplanner.profile;

import com.travelplanner.auth.AuthUser;
import com.travelplanner.profile.dto.ProfileDtos.ProfileStats;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileStatsService stats;

    public ProfileController(ProfileStatsService stats) {
        this.stats = stats;
    }

    @GetMapping("/stats")
    public ProfileStats myStats(AuthUser caller) {
        return stats.forUser(caller.id());
    }
}
