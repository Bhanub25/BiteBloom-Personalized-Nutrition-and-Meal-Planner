package com.example.userservice.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "user_profiles")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    private int age;
    private String gender; // "MALE", "FEMALE", "OTHER"
    private double height; // in cm
    private double weight; // in kg

    @Column(name = "starting_weight")
    private Double startingWeight; // in kg

    @Column(name = "target_weight")
    private double targetWeight; // in kg

    @Column(name = "activity_level")
    private String activityLevel; // "SEDENTARY", "LIGHTLY_ACTIVE", "MODERATELY_ACTIVE", "VERY_ACTIVE", "EXTREMELY_ACTIVE"

    private double bmi;

    @Column(name = "target_calories")
    private int targetCalories;

    @Lob
    @Column(name = "profile_image")
    private String profileImage;

    @Column(name = "phone_number")
    private String phoneNumber;

    @Column(name = "location")
    private String location;

    @Column(name = "health_condition")
    private String healthCondition;

    public void calculateBmiAndCalories() {
        if (height > 0) {
            double heightInMeters = height / 100.0;
            this.bmi = weight / (heightInMeters * heightInMeters);
            
            // Harris-Benedict Equation (BMR)
            double bmr;
            if ("MALE".equalsIgnoreCase(gender)) {
                bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
            } else {
                bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
            }

            // Apply Activity Level multiplier
            double multiplier = 1.2; // default sedentary
            if (activityLevel != null) {
                switch (activityLevel.toUpperCase()) {
                    case "LIGHTLY_ACTIVE" -> multiplier = 1.375;
                    case "MODERATELY_ACTIVE" -> multiplier = 1.55;
                    case "VERY_ACTIVE" -> multiplier = 1.725;
                    case "EXTREMELY_ACTIVE" -> multiplier = 1.9;
                    default -> multiplier = 1.2;
                }
            }

            double maintenanceCalories = bmr * multiplier;

            // Adjust target calories based on goal (weight loss / maintenance / gain)
            if (weight > targetWeight) {
                this.targetCalories = (int) (maintenanceCalories - 500); // 500 kcal deficit
            } else if (weight < targetWeight) {
                this.targetCalories = (int) (maintenanceCalories + 300); // 300 kcal surplus
            } else {
                this.targetCalories = (int) maintenanceCalories;
            }
            
            // Make sure it doesn't fall below a healthy minimum
            if (this.targetCalories < 1200) {
                this.targetCalories = 1200;
            }
        }
    }
}
