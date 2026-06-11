package com.example.userservice.controller;

import com.example.userservice.entity.WaterLog;
import com.example.userservice.service.WaterLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/water")
@Tag(name = "Water Log Controller", description = "Endpoints for logging and tracking daily water intake.")
@SecurityRequirement(name = "Bearer Authentication")
public class WaterLogController {

    private final WaterLogService waterLogService;

    public WaterLogController(WaterLogService waterLogService) {
        this.waterLogService = waterLogService;
    }

    @PostMapping
    @Operation(summary = "Log water intake", description = "Appends water consumed (in Liters) for the current user today.")
    public ResponseEntity<WaterLog> logWater(Principal principal, @RequestBody Map<String, Object> body) {
        double amount = Double.parseDouble(body.get("amount").toString());
        return ResponseEntity.ok(waterLogService.logWater(principal.getName(), amount));
    }

    @GetMapping("/today")
    @Operation(summary = "Get today's water summary", description = "Retrieves the current water intake for today.")
    public ResponseEntity<WaterLog> getTodayWater(Principal principal) {
        return ResponseEntity.ok(waterLogService.getTodayWater(principal.getName()));
    }

    @DeleteMapping("/today")
    @Operation(summary = "Reset today's water", description = "Resets water logged today to 0.")
    public ResponseEntity<WaterLog> resetTodayWater(Principal principal) {
        return ResponseEntity.ok(waterLogService.resetTodayWater(principal.getName()));
    }

    @GetMapping("/history")
    @Operation(summary = "Get water history", description = "Fetches historical water intake records.")
    public ResponseEntity<List<WaterLog>> getWaterHistory(Principal principal) {
        return ResponseEntity.ok(waterLogService.getWaterHistory(principal.getName()));
    }
}
