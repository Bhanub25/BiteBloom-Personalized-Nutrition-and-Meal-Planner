package com.example.userservice.service;

import com.example.userservice.entity.WeightLog;
import java.util.List;

public interface WeightLogService {
    WeightLog logWeight(String username, double weight, double bmi);
    List<WeightLog> getWeightHistory(String username);
    List<WeightLog> getUserWeightHistory(Long userId);
}
