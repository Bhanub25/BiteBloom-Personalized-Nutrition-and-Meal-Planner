package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "nutritionRecommendations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NutritionRecommendation {

    @Id
    private String id;

    private String userId;

    private String userName;

    private String dieticianId;

    private String title;

    private String recommendation;

    private String category;

    @CreatedDate
    private LocalDateTime createdAt;
}
