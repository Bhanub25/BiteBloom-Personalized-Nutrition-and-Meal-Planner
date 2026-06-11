package com.example.userservice.service;

import com.example.userservice.entity.WaterLog;
import java.util.List;

public interface WaterLogService {
    WaterLog logWater(String username, double amount);
    List<WaterLog> getWaterHistory(String username);
    WaterLog getTodayWater(String username);
    WaterLog resetTodayWater(String username);
}
