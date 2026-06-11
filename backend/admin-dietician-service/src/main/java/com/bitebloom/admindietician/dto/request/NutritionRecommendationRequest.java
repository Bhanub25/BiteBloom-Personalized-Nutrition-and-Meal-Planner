package com.bitebloom.admindietician.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class NutritionRecommendationRequest {

    @NotBlank
    private String userId;

    private String userName;

    @NotBlank
    private String title;

    @NotBlank
    private String recommendation;

    private String category;
}
