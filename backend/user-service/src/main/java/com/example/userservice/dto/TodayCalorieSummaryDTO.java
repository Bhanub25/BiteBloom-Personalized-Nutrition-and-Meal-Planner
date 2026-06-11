package com.example.userservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TodayCalorieSummaryDTO {
    private int targetCalories;
    private int consumedCalories;
    private int remainingCalories;
    private List<CalorieLogDTO> logs;
}
