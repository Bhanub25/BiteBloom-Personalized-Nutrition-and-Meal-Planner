package com.example.userservice.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProfileRequest {

    @Min(value = 1, message = "Age must be positive")
    @Max(value = 120, message = "Invalid age")
    private int age;

    @NotBlank(message = "Gender is required")
    private String gender; // "MALE", "FEMALE", "OTHER"

    @Min(value = 50, message = "Height must be at least 50 cm")
    @Max(value = 250, message = "Height must be under 250 cm")
    private double height;

    @Min(value = 10, message = "Weight must be at least 10 kg")
    @Max(value = 500, message = "Weight must be under 500 kg")
    private double weight;

    @Min(value = 10, message = "Target weight must be at least 10 kg")
    @Max(value = 500, message = "Target weight must be under 500 kg")
    private double targetWeight;

    @NotBlank(message = "Activity level is required")
    private String activityLevel; // "SEDENTARY", "LIGHTLY_ACTIVE", "MODERATELY_ACTIVE", "VERY_ACTIVE", "EXTREMELY_ACTIVE"

    private String phoneNumber;
    private String location;
    private String healthCondition;
}
