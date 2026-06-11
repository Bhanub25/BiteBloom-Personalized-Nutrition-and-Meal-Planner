package com.example.userservice.service;

import com.example.userservice.entity.Goal;
import java.util.List;

public interface GoalService {
    Goal saveGoal(String username, String goalType, double targetWeight);
    List<Goal> getGoalHistory(String username);
    Goal getActiveGoal(String username);
}
