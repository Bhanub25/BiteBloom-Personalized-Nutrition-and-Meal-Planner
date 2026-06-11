package com.example.userservice.controller;

import com.example.userservice.dto.CalorieLogDTO;
import com.example.userservice.dto.TodayCalorieSummaryDTO;
import com.example.userservice.service.CalorieLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/calories")
@Tag(name = "Calorie Log Controller", description = "Endpoints for logging food items, calorie intakes, tracking budgets, and viewing histories.")
@SecurityRequirement(name = "Bearer Authentication")
public class CalorieLogController {

    private final CalorieLogService calorieLogService;
    private final com.example.userservice.util.DietPlanHelper dietPlanHelper;

    public CalorieLogController(CalorieLogService calorieLogService, com.example.userservice.util.DietPlanHelper dietPlanHelper) {
        this.calorieLogService = calorieLogService;
        this.dietPlanHelper = dietPlanHelper;
    }

    @PostMapping
    @Operation(summary = "Log food calorie", description = "Records a new food intake item with calorie count, meal type, and date.")
    public ResponseEntity<CalorieLogDTO> logCalorie(Principal principal, @Valid @RequestBody CalorieLogDTO calorieLogDTO) {
        return ResponseEntity.ok(calorieLogService.logCalorie(principal.getName(), calorieLogDTO));
    }

    @GetMapping("/today")
    @Operation(summary = "Get today's calorie budget summary", description = "Returns dynamic statistics on budget targets, total calories logged today, and remaining calories.")
    public ResponseEntity<TodayCalorieSummaryDTO> getTodaySummary(Principal principal, jakarta.servlet.http.HttpServletRequest request) {
        TodayCalorieSummaryDTO summary = calorieLogService.getTodaySummary(principal.getName());
        int dieticianCals = dietPlanHelper.getDietPlanCalories(request.getHeader("Authorization"));
        if (dieticianCals > 0) {
            summary.setTargetCalories(dieticianCals);
            summary.setRemainingCalories(dieticianCals - summary.getConsumedCalories());
        }
        return ResponseEntity.ok(summary);
    }

    @GetMapping("/history")
    @Operation(summary = "Get historical calorie logs", description = "Retrieves a list of all historical calorie log entries for the active user.")
    public ResponseEntity<List<CalorieLogDTO>> getHistory(Principal principal) {
        return ResponseEntity.ok(calorieLogService.getHistory(principal.getName()));
    }

    @DeleteMapping("/today")
    @Operation(summary = "Reset today's calorie logs", description = "Deletes all calorie logs for the active user for today.")
    public ResponseEntity<Void> resetTodayLogs(Principal principal) {
        calorieLogService.resetTodayLogs(principal.getName());
        return ResponseEntity.noContent().build();
    }
}
