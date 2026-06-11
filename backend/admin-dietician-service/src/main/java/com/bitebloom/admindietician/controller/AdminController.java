package com.bitebloom.admindietician.controller;

import com.bitebloom.admindietician.dto.response.ApiResponse;
import com.bitebloom.admindietician.entity.AdminNotification;
import com.bitebloom.admindietician.entity.Dietician;
import com.bitebloom.admindietician.entity.Report;
import com.bitebloom.admindietician.entity.Article;
import com.bitebloom.admindietician.entity.AdminGoal;
import com.bitebloom.admindietician.repository.AdminGoalRepository;
import com.bitebloom.admindietician.repository.AdminNotificationRepository;
import com.bitebloom.admindietician.service.AdminService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin")
@SecurityRequirement(name = "bearerAuth")
public class AdminController {

    private final AdminService adminService;
    private final AdminGoalRepository adminGoalRepository;
    private final AdminNotificationRepository adminNotificationRepository;
    private final com.bitebloom.admindietician.repository.DietPlanRepository dietPlanRepository;
    private final com.bitebloom.admindietician.repository.ConsultationNoteRepository consultationNoteRepository;
    private final com.bitebloom.admindietician.repository.NutritionRecommendationRepository nutritionRecommendationRepository;

    @GetMapping("/diet-plans")
    public ResponseEntity<ApiResponse<List<com.bitebloom.admindietician.entity.DietPlan>>> getAllDietPlans() {
        return ResponseEntity.ok(ApiResponse.success(dietPlanRepository.findAll()));
    }

    @GetMapping("/consultation-notes")
    public ResponseEntity<ApiResponse<List<com.bitebloom.admindietician.entity.ConsultationNote>>> getAllConsultationNotes() {
        return ResponseEntity.ok(ApiResponse.success(consultationNoteRepository.findAll()));
    }

    @GetMapping("/recommendations")
    public ResponseEntity<ApiResponse<List<com.bitebloom.admindietician.entity.NutritionRecommendation>>> getAllRecommendations() {
        return ResponseEntity.ok(ApiResponse.success(nutritionRecommendationRepository.findAll()));
    }

    private String token(HttpServletRequest request) {
        return request.getHeader("Authorization");
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<Map<String, Object>>> dashboard(HttpServletRequest request) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getDashboard(token(request))));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> users(HttpServletRequest request) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getUsers(token(request))));
    }

    @PatchMapping("/users/{id}/block")
    public ResponseEntity<ApiResponse<Void>> blockUser(
            HttpServletRequest request,
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body) {
        boolean active = body.getOrDefault("active", false);
        adminService.blockUser(token(request), id, active);
        return ResponseEntity.ok(ApiResponse.success(active ? "User unblocked" : "User blocked", null));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(HttpServletRequest request, @PathVariable Long id) {
        adminService.deleteUser(token(request), id);
        return ResponseEntity.ok(ApiResponse.success("User deleted", null));
    }

    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<List<Report>>> reports() {
        return ResponseEntity.ok(ApiResponse.success(adminService.getReports()));
    }

    @PostMapping("/reports")
    public ResponseEntity<ApiResponse<Report>> createReport(@RequestBody Report report) {
        return ResponseEntity.ok(ApiResponse.success("Report created", adminService.createReport(report)));
    }

    @PutMapping("/reports/{id}")
    public ResponseEntity<ApiResponse<Report>> updateReport(@PathVariable String id, @RequestBody Report report) {
        return ResponseEntity.ok(ApiResponse.success("Report updated", adminService.updateReport(id, report)));
    }

    @GetMapping("/dieticians")
    public ResponseEntity<ApiResponse<List<Dietician>>> dieticians() {
        return ResponseEntity.ok(ApiResponse.success(adminService.getDieticians()));
    }

    @PostMapping("/dieticians")
    public ResponseEntity<ApiResponse<Dietician>> createDietician(@RequestBody Dietician dietician) {
        return ResponseEntity.ok(ApiResponse.success("Dietician created", adminService.createDietician(dietician)));
    }

    @PutMapping("/dieticians/{id}")
    public ResponseEntity<ApiResponse<Dietician>> updateDietician(@PathVariable String id, @RequestBody Dietician dietician) {
        return ResponseEntity.ok(ApiResponse.success("Dietician updated", adminService.updateDietician(id, dietician)));
    }

    @DeleteMapping("/dieticians/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteDietician(@PathVariable String id) {
        adminService.deleteDietician(id);
        return ResponseEntity.ok(ApiResponse.success("Dietician deleted", null));
    }

    @PatchMapping("/dieticians/{id}/assign")
    public ResponseEntity<ApiResponse<Dietician>> assignPatients(
            @PathVariable String id,
            @RequestBody List<String> userEmails) {
        return ResponseEntity.ok(ApiResponse.success("Patients assigned", adminService.assignPatients(id, userEmails)));
    }

    @PostMapping("/articles")
    public ResponseEntity<ApiResponse<Article>> createArticle(@RequestBody Article article) {
        return ResponseEntity.ok(ApiResponse.success("Article created", adminService.createKeyArticle(article)));
    }

    @DeleteMapping("/articles/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteArticle(@PathVariable String id) {
        adminService.deleteArticle(id);
        return ResponseEntity.ok(ApiResponse.success("Article deleted", null));
    }

    @PostMapping("/goals")
    public ResponseEntity<ApiResponse<AdminGoal>> saveGoal(@RequestBody AdminGoal goal) {
        if (goal.getCreatedAt() == null) {
            goal.setCreatedAt(java.time.LocalDateTime.now());
        }
        AdminGoal saved = adminGoalRepository.save(goal);
        return ResponseEntity.ok(ApiResponse.success("Goal saved successfully", saved));
    }

    @DeleteMapping("/goals/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteGoal(@PathVariable String id) {
        adminGoalRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Goal deleted successfully", null));
    }

    // ─────────────────────────────────────────────
    //  Subscription Notifications
    // ─────────────────────────────────────────────

    /** Get all active (non-dismissed) subscription notifications */
    @GetMapping("/notifications")
    public ResponseEntity<ApiResponse<List<AdminNotification>>> getNotifications() {
        return ResponseEntity.ok(ApiResponse.success(
                adminNotificationRepository.findByDismissedFalseOrderByCreatedAtDesc()));
    }

    /** Create a new subscription notification (idempotent – skips if already exists for that email) */
    @PostMapping("/notifications")
    public ResponseEntity<ApiResponse<AdminNotification>> createNotification(
            @RequestBody AdminNotification notification) {
        // Prevent duplicate notifications for the same user
        if (notification.getUserEmail() != null &&
                adminNotificationRepository.existsByUserEmailAndDismissedFalse(notification.getUserEmail())) {
            return ResponseEntity.ok(ApiResponse.success("Notification already exists", null));
        }
        if (notification.getCreatedAt() == null) {
            notification.setCreatedAt(java.time.LocalDateTime.now());
        }
        AdminNotification saved = adminNotificationRepository.save(notification);
        return ResponseEntity.ok(ApiResponse.success("Notification created", saved));
    }

    /** Dismiss (soft-delete) a notification by id after dietician is assigned */
    @DeleteMapping("/notifications/{id}")
    public ResponseEntity<ApiResponse<Void>> dismissNotification(@PathVariable String id) {
        adminNotificationRepository.findById(id).ifPresent(n -> {
            n.setDismissed(true);
            adminNotificationRepository.save(n);
        });
        return ResponseEntity.ok(ApiResponse.success("Notification dismissed", null));
    }
}
