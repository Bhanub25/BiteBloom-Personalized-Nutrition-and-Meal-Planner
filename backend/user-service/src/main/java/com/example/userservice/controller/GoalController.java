package com.example.userservice.controller;

import com.example.userservice.entity.Goal;
import com.example.userservice.service.GoalService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/goals")
@Tag(name = "Goal Controller", description = "Endpoints for managing user health goals.")
@SecurityRequirement(name = "Bearer Authentication")
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    @PostMapping
    @Operation(summary = "Save user goal", description = "Sets the user's active goal (e.g. WEIGHT_LOSS, MUSCLE_GAIN, MAINTENANCE) and target weight.")
    public ResponseEntity<Goal> saveGoal(Principal principal, @RequestBody Map<String, Object> body) {
        String goalType = (String) body.get("goalType");
        double targetWeight = Double.parseDouble(body.get("targetWeight").toString());
        return ResponseEntity.ok(goalService.saveGoal(principal.getName(), goalType, targetWeight));
    }

    @GetMapping("/my")
    @Operation(summary = "Get user's active goal", description = "Fetches the active goal of the logged-in user.")
    public ResponseEntity<Goal> getActiveGoal(Principal principal) {
        Goal active = goalService.getActiveGoal(principal.getName());
        if (active == null) {
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.ok(active);
    }

    @GetMapping("/history")
    @Operation(summary = "Get user's goal history", description = "Fetches all goals historical tracking details.")
    public ResponseEntity<List<Goal>> getGoalHistory(Principal principal) {
        return ResponseEntity.ok(goalService.getGoalHistory(principal.getName()));
    }
}
