package com.example.userservice.service;

import com.example.userservice.entity.Goal;
import com.example.userservice.entity.User;
import com.example.userservice.repository.GoalRepository;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class GoalServiceImpl implements GoalService {

    private final GoalRepository goalRepository;
    private final UserRepository userRepository;

    public GoalServiceImpl(GoalRepository goalRepository, UserRepository userRepository) {
        this.goalRepository = goalRepository;
        this.userRepository = userRepository;
    }

    @Override
    public Goal saveGoal(String username, String goalType, double targetWeight) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        // Deactivate previous active goals
        Optional<Goal> activeGoalOpt = goalRepository.findByUserIdAndStatus(user.getId(), "ACTIVE");
        activeGoalOpt.ifPresent(g -> {
            g.setStatus("COMPLETED");
            goalRepository.save(g);
        });

        Goal newGoal = Goal.builder()
                .user(user)
                .goalType(goalType.toUpperCase())
                .targetWeight(targetWeight)
                .startDate(LocalDate.now())
                .status("ACTIVE")
                .build();

        return goalRepository.save(newGoal);
    }

    @Override
    public List<Goal> getGoalHistory(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
        return goalRepository.findByUserIdOrderByStartDateDesc(user.getId());
    }

    @Override
    public Goal getActiveGoal(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
        return goalRepository.findByUserIdAndStatus(user.getId(), "ACTIVE")
                .orElse(null);
    }
}
