package com.example.userservice.service;

import com.example.userservice.dto.CalorieLogDTO;
import com.example.userservice.dto.TodayCalorieSummaryDTO;
import com.example.userservice.entity.CalorieLog;
import com.example.userservice.entity.User;
import com.example.userservice.entity.UserProfile;
import com.example.userservice.exception.ResourceNotFoundException;
import com.example.userservice.repository.CalorieLogRepository;
import com.example.userservice.repository.UserProfileRepository;
import com.example.userservice.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class CalorieLogServiceImpl implements CalorieLogService {

    private final CalorieLogRepository calorieLogRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;

    public CalorieLogServiceImpl(CalorieLogRepository calorieLogRepository,
                                 UserRepository userRepository,
                                 UserProfileRepository userProfileRepository) {
        this.calorieLogRepository = calorieLogRepository;
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
    }

    @Override
    public CalorieLogDTO logCalorie(String username, CalorieLogDTO calorieLogDTO) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        CalorieLog log = CalorieLog.builder()
                .user(user)
                .date(calorieLogDTO.getDate() != null ? calorieLogDTO.getDate() : LocalDate.now())
                .foodName(calorieLogDTO.getFoodName())
                .calories(calorieLogDTO.getCalories())
                .mealType(calorieLogDTO.getMealType().toUpperCase())
                .build();

        CalorieLog savedLog = calorieLogRepository.save(log);
        return mapToDTO(savedLog);
    }

    @Override
    public TodayCalorieSummaryDTO getTodaySummary(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        int targetCalories = 2000;
        java.util.Optional<UserProfile> profileOpt = userProfileRepository.findByUserId(user.getId());
        if (profileOpt.isPresent()) {
            targetCalories = profileOpt.get().getTargetCalories();
        }
        List<CalorieLog> todayLogs = calorieLogRepository.findByUserIdAndDate(user.getId(), LocalDate.now());
        
        int consumedCalories = todayLogs.stream()
                .mapToInt(CalorieLog::getCalories)
                .sum();
        
        int remainingCalories = targetCalories - consumedCalories;

        List<CalorieLogDTO> logDTOs = todayLogs.stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());

        return TodayCalorieSummaryDTO.builder()
                .targetCalories(targetCalories)
                .consumedCalories(consumedCalories)
                .remainingCalories(remainingCalories)
                .logs(logDTOs)
                .build();
    }

    @Override
    public void resetTodayLogs(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
        
        List<CalorieLog> todayLogs = calorieLogRepository.findByUserIdAndDate(user.getId(), LocalDate.now());
        if (!todayLogs.isEmpty()) {
            calorieLogRepository.deleteAll(todayLogs);
        }
    }

    @Override
    public List<CalorieLogDTO> getHistory(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        List<CalorieLog> logs = calorieLogRepository.findByUserId(user.getId());
        return logs.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Override
    public List<CalorieLogDTO> getUserCalorieHistory(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        List<CalorieLog> logs = calorieLogRepository.findByUserId(user.getId());
        return logs.stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    private CalorieLogDTO mapToDTO(CalorieLog log) {
        return CalorieLogDTO.builder()
                .id(log.getId())
                .date(log.getDate())
                .foodName(log.getFoodName())
                .calories(log.getCalories())
                .mealType(log.getMealType())
                .build();
    }
}
