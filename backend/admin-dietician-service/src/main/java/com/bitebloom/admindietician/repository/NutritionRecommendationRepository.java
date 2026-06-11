package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.NutritionRecommendation;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface NutritionRecommendationRepository extends MongoRepository<NutritionRecommendation, String> {

    List<NutritionRecommendation> findByUserId(String userId);

    List<NutritionRecommendation> findByDieticianId(String dieticianId);
}
