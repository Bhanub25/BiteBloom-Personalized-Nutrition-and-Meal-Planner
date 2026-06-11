package com.example.userservice.service;

import com.example.userservice.entity.User;
import com.example.userservice.entity.WeightLog;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.repository.WeightLogRepository;
import com.example.userservice.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class WeightLogServiceImpl implements WeightLogService {

    private final WeightLogRepository weightLogRepository;
    private final UserRepository userRepository;

    public WeightLogServiceImpl(WeightLogRepository weightLogRepository, UserRepository userRepository) {
        this.weightLogRepository = weightLogRepository;
        this.userRepository = userRepository;
    }

    @Override
    public WeightLog logWeight(String username, double weight, double bmi) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        LocalDate today = LocalDate.now();
        Optional<WeightLog> logOpt = weightLogRepository.findByUserIdAndDate(user.getId(), today);

        WeightLog log;
        if (logOpt.isPresent()) {
            log = logOpt.get();
            log.setWeight(weight);
            log.setBmi(bmi);
        } else {
            log = WeightLog.builder()
                    .user(user)
                    .weight(weight)
                    .bmi(bmi)
                    .date(today)
                    .build();
        }

        return weightLogRepository.save(log);
    }

    @Override
    public List<WeightLog> getWeightHistory(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
        return weightLogRepository.findByUserIdOrderByDateAsc(user.getId());
    }

    @Override
    public List<WeightLog> getUserWeightHistory(Long userId) {
        return weightLogRepository.findByUserIdOrderByDateAsc(userId);
    }
}
