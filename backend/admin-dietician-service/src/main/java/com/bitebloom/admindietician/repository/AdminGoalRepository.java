package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.AdminGoal;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AdminGoalRepository extends MongoRepository<AdminGoal, String> {
}
