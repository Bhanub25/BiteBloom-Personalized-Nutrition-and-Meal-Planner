package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.DietPlan;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface DietPlanRepository extends MongoRepository<DietPlan, String> {

    List<DietPlan> findByDieticianId(String dieticianId);

    List<DietPlan> findByAssignedUserIdsContaining(String userId);
}
