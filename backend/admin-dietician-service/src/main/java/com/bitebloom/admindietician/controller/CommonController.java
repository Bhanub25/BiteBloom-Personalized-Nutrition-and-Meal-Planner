package com.bitebloom.admindietician.controller;

import com.bitebloom.admindietician.entity.Dietician;
import com.bitebloom.admindietician.entity.NutritionRecommendation;
import com.bitebloom.admindietician.entity.Article;
import com.bitebloom.admindietician.entity.DietPlan;
import com.bitebloom.admindietician.repository.DieticianRepository;
import com.bitebloom.admindietician.repository.NutritionRecommendationRepository;
import com.bitebloom.admindietician.repository.ArticleRepository;
import com.bitebloom.admindietician.service.DietPlanService;
import com.bitebloom.admindietician.client.UserServiceClient;
import com.bitebloom.admindietician.security.AccountPrincipal;
import com.bitebloom.admindietician.dto.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;

import com.bitebloom.admindietician.entity.AdminGoal;
import com.bitebloom.admindietician.repository.AdminGoalRepository;

@RestController
@RequestMapping("/api/common")
@RequiredArgsConstructor
public class CommonController {

    private final DieticianRepository dieticianRepository;
    private final NutritionRecommendationRepository recommendationRepository;
    private final ArticleRepository articleRepository;
    private final DietPlanService dietPlanService;
    private final UserServiceClient userServiceClient;
    private final AdminGoalRepository adminGoalRepository;

    private AccountPrincipal currentAccount() {
        return (AccountPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    @GetMapping("/admin-goals")
    public ResponseEntity<ApiResponse<List<AdminGoal>>> getAdminGoals() {
        List<AdminGoal> list = adminGoalRepository.findAll();
        // Sort by creation date descending
        list.sort((g1, g2) -> {
            if (g1.getCreatedAt() == null) return 1;
            if (g2.getCreatedAt() == null) return -1;
            return g2.getCreatedAt().compareTo(g1.getCreatedAt());
        });
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @GetMapping("/dieticians")
    public ResponseEntity<ApiResponse<List<Dietician>>> getDieticians() {
        List<Dietician> list = dieticianRepository.findAll();
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getUsers(HttpServletRequest request) {
        String token = request.getHeader("Authorization");
        List<Map<String, Object>> users = userServiceClient.getAllUsers(token);
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    @GetMapping("/recommendations/my")
    public ResponseEntity<ApiResponse<List<NutritionRecommendation>>> getMyRecommendations(HttpServletRequest request) {
        String userId = currentAccount().getId();
        String usernameOrEmail = currentAccount().getEmail();
        
        List<NutritionRecommendation> list = recommendationRepository.findByUserId(userId);
        if (list.isEmpty()) {
            list = recommendationRepository.findByUserId(usernameOrEmail);
        }
        
        String token = request.getHeader("Authorization");
        if (token != null && token.startsWith("Bearer ")) {
            Map<String, Object> userMe = userServiceClient.getUserMe(token);
            if (userMe != null) {
                String actualEmail = (String) userMe.get("email");
                String actualId = userMe.get("id") != null ? String.valueOf(userMe.get("id")) : null;
                
                if (list.isEmpty() && actualEmail != null) {
                    list = recommendationRepository.findByUserId(actualEmail);
                }
                if (list.isEmpty() && actualId != null) {
                    list = recommendationRepository.findByUserId(actualId);
                }
            }
        }
        
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @GetMapping("/articles")
    public ResponseEntity<ApiResponse<List<Article>>> getArticles() {
        List<Article> list = articleRepository.findAll();
        // Sort by creation date descending
        list.sort((a1, a2) -> {
            if (a1.getCreatedAt() == null) return 1;
            if (a2.getCreatedAt() == null) return -1;
            return a2.getCreatedAt().compareTo(a1.getCreatedAt());
        });
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @GetMapping("/diet-plans/my")
    public ResponseEntity<ApiResponse<List<DietPlan>>> getMyDietPlans(HttpServletRequest request) {
        String email = currentAccount().getEmail();
        String userId = currentAccount().getId();
        
        List<DietPlan> list = dietPlanService.getPlansForUser(userId);
        if (list.isEmpty()) {
            list = dietPlanService.getPlansForUser(email);
        }
        
        String token = request.getHeader("Authorization");
        if (token != null && token.startsWith("Bearer ")) {
            Map<String, Object> userMe = userServiceClient.getUserMe(token);
            if (userMe != null) {
                String actualEmail = (String) userMe.get("email");
                String actualId = userMe.get("id") != null ? String.valueOf(userMe.get("id")) : null;
                
                if (list.isEmpty() && actualEmail != null) {
                    list = dietPlanService.getPlansForUser(actualEmail);
                }
                if (list.isEmpty() && actualId != null) {
                    list = dietPlanService.getPlansForUser(actualId);
                }
            }
        }
        
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PostMapping("/dieticians/{id}/rate")
    public ResponseEntity<ApiResponse<Dietician>> rateDietician(
            @PathVariable String id,
            @RequestBody Map<String, Double> body) {
        
        Dietician dietician = dieticianRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Dietician not found: " + id));
        
        double ratingVal = body.getOrDefault("rating", 5.0);
        
        List<Double> ratings = dietician.getClientRatings();
        if (ratings == null) {
            ratings = new java.util.ArrayList<>();
        }
        ratings.add(ratingVal);
        dietician.setClientRatings(ratings);
        
        // Calculate average
        double sum = 0.0;
        for (double r : ratings) {
            sum += r;
        }
        double avg = ratings.isEmpty() ? 5.0 : sum / ratings.size();
        // Round to 1 decimal place
        avg = Math.round(avg * 10.0) / 10.0;
        
        dietician.setRating(avg);
        Dietician saved = dieticianRepository.save(dietician);
        
        return ResponseEntity.ok(ApiResponse.success("Rating submitted", saved));
    }
}
