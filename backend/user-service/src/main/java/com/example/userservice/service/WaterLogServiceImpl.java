package com.example.userservice.service;

import com.example.userservice.entity.User;
import com.example.userservice.entity.WaterLog;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.repository.WaterLogRepository;
import com.example.userservice.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class WaterLogServiceImpl implements WaterLogService {

    private final WaterLogRepository waterLogRepository;
    private final UserRepository userRepository;

    public WaterLogServiceImpl(WaterLogRepository waterLogRepository, UserRepository userRepository) {
        this.waterLogRepository = waterLogRepository;
        this.userRepository = userRepository;
    }

    @Override
    public WaterLog logWater(String username, double amount) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        LocalDate today = LocalDate.now();
        Optional<WaterLog> logOpt = waterLogRepository.findByUserIdAndDate(user.getId(), today);

        WaterLog log;
        if (logOpt.isPresent()) {
            log = logOpt.get();
            log.setAmount(log.getAmount() + amount);
        } else {
            log = WaterLog.builder()
                    .user(user)
                    .amount(amount)
                    .date(today)
                    .build();
        }

        return waterLogRepository.save(log);
    }

    @Override
    public List<WaterLog> getWaterHistory(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
        return waterLogRepository.findByUserIdOrderByDateDesc(user.getId());
    }

    @Override
    public WaterLog getTodayWater(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        LocalDate today = LocalDate.now();
        return waterLogRepository.findByUserIdAndDate(user.getId(), today)
                .orElse(WaterLog.builder()
                        .user(user)
                        .amount(0.0)
                        .date(today)
                        .build());
    }

    @Override
    public WaterLog resetTodayWater(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        LocalDate today = LocalDate.now();
        Optional<WaterLog> logOpt = waterLogRepository.findByUserIdAndDate(user.getId(), today);
        WaterLog log;
        if (logOpt.isPresent()) {
            log = logOpt.get();
            log.setAmount(0.0);
            log = waterLogRepository.save(log);
        } else {
            log = WaterLog.builder()
                    .user(user)
                    .amount(0.0)
                    .date(today)
                    .build();
            log = waterLogRepository.save(log);
        }
        return log;
    }
}
