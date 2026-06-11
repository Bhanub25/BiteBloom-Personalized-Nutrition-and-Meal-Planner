package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.Analytics;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface AnalyticsRepository extends MongoRepository<Analytics, String> {

    List<Analytics> findByDieticianId(String dieticianId);

    List<Analytics> findByUserId(String userId);

    List<Analytics> findByType(String type);
}
