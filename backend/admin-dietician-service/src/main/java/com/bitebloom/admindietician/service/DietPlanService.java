package com.bitebloom.admindietician.service;

import com.bitebloom.admindietician.dto.request.AssignPlanRequest;
import com.bitebloom.admindietician.dto.request.DietPlanRequest;
import com.bitebloom.admindietician.entity.DietPlan;
import com.bitebloom.admindietician.entity.Dietician;
import com.bitebloom.admindietician.exception.ResourceNotFoundException;
import com.bitebloom.admindietician.repository.DietPlanRepository;
import com.bitebloom.admindietician.repository.DieticianRepository;
import com.bitebloom.admindietician.security.AccountPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DietPlanService {

    private final DietPlanRepository dietPlanRepository;
    private final DieticianRepository dieticianRepository;

    private AccountPrincipal currentAccount() {
        return (AccountPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    public List<DietPlan> getMyPlans() {
        return dietPlanRepository.findByDieticianId(currentAccount().getId());
    }

    public List<DietPlan> getAllPlans() {
        return dietPlanRepository.findAll();
    }

    public DietPlan create(DietPlanRequest request) {
        AccountPrincipal account = currentAccount();
        Dietician dietician = dieticianRepository.findById(account.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Dietician not found"));

        DietPlan plan = DietPlan.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .dieticianId(dietician.getId())
                .dieticianName(dietician.getName())
                .goalType(request.getGoalType())
                .dailyCalories(request.getDailyCalories())
                .meals(request.getMeals() != null ? request.getMeals() : new ArrayList<>())
                .assignedUserIds(request.getAssignedUserIds() != null ? request.getAssignedUserIds() : new ArrayList<>())
                .status(request.getStatus() != null ? request.getStatus() : "ACTIVE")
                .build();

        return dietPlanRepository.save(plan);
    }

    public DietPlan update(String id, DietPlanRequest request) {
        DietPlan plan = dietPlanRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found"));

        if (request.getTitle() != null) plan.setTitle(request.getTitle());
        if (request.getDescription() != null) plan.setDescription(request.getDescription());
        if (request.getGoalType() != null) plan.setGoalType(request.getGoalType());
        if (request.getDailyCalories() != null) plan.setDailyCalories(request.getDailyCalories());
        if (request.getMeals() != null) plan.setMeals(request.getMeals());
        if (request.getStatus() != null) plan.setStatus(request.getStatus());

        return dietPlanRepository.save(plan);
    }

    public DietPlan assign(String planId, AssignPlanRequest request) {
        DietPlan plan = dietPlanRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("Diet plan not found"));
        plan.setAssignedUserIds(new ArrayList<>(request.getUserIds()));
        return dietPlanRepository.save(plan);
    }

    public void delete(String id) {
        if (!dietPlanRepository.existsById(id)) {
            throw new ResourceNotFoundException("Diet plan not found");
        }
        dietPlanRepository.deleteById(id);
    }

    public List<DietPlan> getPlansForUser(String userId) {
        return dietPlanRepository.findByAssignedUserIdsContaining(userId);
    }

    public DietPlan getClientPlan(String clientId) {
        List<DietPlan> plans = dietPlanRepository.findByAssignedUserIdsContaining(clientId);
        if (plans.isEmpty()) {
            return null;
        }
        return plans.get(0);
    }
}
