package com.bitebloom.admindietician.dto.request;

import com.bitebloom.admindietician.entity.DietPlan;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.List;

@Data
public class DietPlanRequest {

    @NotBlank
    private String title;

    private String description;

    private String goalType;

    private Integer dailyCalories;

    private List<DietPlan.MealItem> meals;

    private List<String> assignedUserIds;

    private String status;
}
