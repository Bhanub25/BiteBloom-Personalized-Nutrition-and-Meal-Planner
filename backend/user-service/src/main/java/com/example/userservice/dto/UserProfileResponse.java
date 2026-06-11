package com.example.userservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProfileResponse {
    private Long profileId;
    private Long userId;
    private String username;
    private String email;
    private int age;
    private String gender;
    private double height;
    private double weight;
    private double startingWeight;
    private double targetWeight;
    private String activityLevel;
    private double bmi;
    private int targetCalories;
    private String profileImage;
    private String phoneNumber;
    private String location;
    private String healthCondition;
}
