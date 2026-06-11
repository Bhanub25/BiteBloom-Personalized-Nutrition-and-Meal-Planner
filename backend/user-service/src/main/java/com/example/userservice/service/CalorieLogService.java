package com.example.userservice.service;

import com.example.userservice.dto.CalorieLogDTO;
import com.example.userservice.dto.TodayCalorieSummaryDTO;
import java.util.List;

public interface CalorieLogService {
    CalorieLogDTO logCalorie(String username, CalorieLogDTO calorieLogDTO);
    TodayCalorieSummaryDTO getTodaySummary(String username);
    List<CalorieLogDTO> getHistory(String username);
    
    // Internal Dietician feature: get user logs to track progress
    List<CalorieLogDTO> getUserCalorieHistory(Long userId);
    
    void resetTodayLogs(String username);
}
