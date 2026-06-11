package com.example.userservice.controller;

import com.example.userservice.entity.WeightLog;
import com.example.userservice.service.WeightLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/weight-history")
@Tag(name = "Weight Log Controller", description = "Endpoints for logging and tracking user weight over time.")
@SecurityRequirement(name = "Bearer Authentication")
public class WeightLogController {

    private final WeightLogService weightLogService;

    public WeightLogController(WeightLogService weightLogService) {
        this.weightLogService = weightLogService;
    }

    @PostMapping
    @Operation(summary = "Log current weight", description = "Records a weight entry for the active user.")
    public ResponseEntity<WeightLog> logWeight(Principal principal, @RequestBody Map<String, Object> body) {
        double weight = Double.parseDouble(body.get("weight").toString());
        double bmi = Double.parseDouble(body.get("bmi").toString());
        return ResponseEntity.ok(weightLogService.logWeight(principal.getName(), weight, bmi));
    }

    @GetMapping
    @Operation(summary = "Get weight history", description = "Fetches the full history of weight tracking entries.")
    public ResponseEntity<List<WeightLog>> getWeightHistory(Principal principal) {
        return ResponseEntity.ok(weightLogService.getWeightHistory(principal.getName()));
    }
}
