package com.bitebloom.admindietician.controller;

import com.bitebloom.admindietician.dto.request.AssignPlanRequest;
import com.bitebloom.admindietician.dto.request.DietPlanRequest;
import com.bitebloom.admindietician.dto.response.ApiResponse;
import com.bitebloom.admindietician.entity.DietPlan;
import com.bitebloom.admindietician.service.DietPlanService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dietician/plans")
@RequiredArgsConstructor
@PreAuthorize("hasRole('DIETICIAN')")
@Tag(name = "Diet Plans")
@SecurityRequirement(name = "bearerAuth")
public class DietPlanController {

    private final DietPlanService dietPlanService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<DietPlan>>> myPlans() {
        return ResponseEntity.ok(ApiResponse.success(dietPlanService.getMyPlans()));
    }

    @GetMapping("/client/{clientId}")
    public ResponseEntity<ApiResponse<DietPlan>> getClientPlan(@PathVariable String clientId) {
        return ResponseEntity.ok(ApiResponse.success(dietPlanService.getClientPlan(clientId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<DietPlan>> create(@Valid @RequestBody DietPlanRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Diet plan created", dietPlanService.create(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<DietPlan>> update(
            @PathVariable String id,
            @Valid @RequestBody DietPlanRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Diet plan updated", dietPlanService.update(id, request)));
    }

    @PostMapping("/{id}/assign")
    public ResponseEntity<ApiResponse<DietPlan>> assign(
            @PathVariable String id,
            @Valid @RequestBody AssignPlanRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Plan assigned", dietPlanService.assign(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String id) {
        dietPlanService.delete(id);
        return ResponseEntity.ok(ApiResponse.success("Diet plan deleted", null));
    }
}
