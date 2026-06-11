package com.bitebloom.admindietician.controller;
import com.bitebloom.admindietician.dto.request.NutritionRecommendationRequest;
import com.bitebloom.admindietician.dto.request.ProgressRequest;
import com.bitebloom.admindietician.dto.response.ApiResponse;
import com.bitebloom.admindietician.entity.Analytics;
import com.bitebloom.admindietician.entity.Dietician;
import com.bitebloom.admindietician.entity.NutritionRecommendation;
import com.bitebloom.admindietician.service.DieticianService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dietician")
@RequiredArgsConstructor
@PreAuthorize("hasRole('DIETICIAN')")
@Tag(name = "Dietician")
@SecurityRequirement(name = "bearerAuth")
public class DieticianController {

    private final DieticianService dieticianService;

    private String token(HttpServletRequest request) {
        return request.getHeader("Authorization");
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<Map<String, Object>>> dashboard(HttpServletRequest request) {
        return ResponseEntity.ok(ApiResponse.success(dieticianService.getDashboard(token(request))));
    }

    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<Dietician>> profile() {
        return ResponseEntity.ok(ApiResponse.success(dieticianService.getProfile()));
    }

    @GetMapping("/appointments")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> appointments(HttpServletRequest request) {
        return ResponseEntity.ok(ApiResponse.success(dieticianService.getAppointments(token(request))));
    }

    @PatchMapping("/appointments/{id}/status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateAppointment(
            HttpServletRequest request,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(ApiResponse.success(
                "Appointment updated",
                dieticianService.updateAppointmentStatus(token(request), id, body.get("status"))));
    }

    @PostMapping("/recommendations")
    public ResponseEntity<ApiResponse<NutritionRecommendation>> addRecommendation(
            @Valid @RequestBody NutritionRecommendationRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                "Recommendation added",
                dieticianService.addRecommendation(request)));
    }

    @GetMapping("/recommendations")
    public ResponseEntity<ApiResponse<List<NutritionRecommendation>>> recommendations() {
        return ResponseEntity.ok(ApiResponse.success(dieticianService.getRecommendations()));
    }

    @PostMapping("/progress")
    public ResponseEntity<ApiResponse<Analytics>> trackProgress(@Valid @RequestBody ProgressRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Progress tracked", dieticianService.trackProgress(request)));
    }

    @GetMapping("/progress/{userId}")
    public ResponseEntity<ApiResponse<List<Analytics>>> getProgress(@PathVariable String userId) {
        return ResponseEntity.ok(ApiResponse.success(dieticianService.getProgressForUser(userId)));
    }
}