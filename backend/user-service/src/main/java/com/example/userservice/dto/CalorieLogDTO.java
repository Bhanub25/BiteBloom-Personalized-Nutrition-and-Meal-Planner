package com.example.userservice.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CalorieLogDTO {
    private Long id;
    
    private LocalDate date;

    @NotBlank(message = "Food name is required")
    private String foodName;

    @Min(value = 1, message = "Calories must be greater than zero")
    private int calories;

    @NotBlank(message = "Meal type is required")
    private String mealType; // "BREAKFAST", "LUNCH", "DINNER", "SNACK"
}
