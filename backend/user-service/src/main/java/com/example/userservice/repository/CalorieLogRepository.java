package com.example.userservice.repository;

import com.example.userservice.entity.CalorieLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface CalorieLogRepository extends JpaRepository<CalorieLog, Long> {
    List<CalorieLog> findByUserIdAndDate(Long userId, LocalDate date);
    List<CalorieLog> findByUserId(Long userId);
}
