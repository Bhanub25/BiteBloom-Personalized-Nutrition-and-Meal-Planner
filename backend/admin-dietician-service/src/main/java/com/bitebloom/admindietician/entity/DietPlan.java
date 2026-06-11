package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "dietPlans")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DietPlan {

    @Id
    private String id;

    private String title;

    private String description;

    private String dieticianId;

    private String dieticianName;

    private String goalType;

    private Integer dailyCalories;

    @Builder.Default
    private List<MealItem> meals = new ArrayList<>();

    @Builder.Default
    private List<String> assignedUserIds = new ArrayList<>();

    @Builder.Default
    private String status = "ACTIVE";

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MealItem {
        private String mealType;
        private String foodName;
        private String portion;
        private Integer calories;
        private Double protein;
        private Double carbs;
        private Double fat;
        private String time;
        private String category;
        private Integer day;
    }
}
