package com.example.userservice.repository;

import com.example.userservice.entity.WaterLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface WaterLogRepository extends JpaRepository<WaterLog, Long> {
    List<WaterLog> findByUserIdOrderByDateDesc(Long userId);
    Optional<WaterLog> findByUserIdAndDate(Long userId, LocalDate date);
}
