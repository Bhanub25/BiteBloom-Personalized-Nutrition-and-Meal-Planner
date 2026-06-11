package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.Dietician;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface DieticianRepository extends MongoRepository<Dietician, String> {

    Optional<Dietician> findByEmail(String email);

    boolean existsByEmail(String email);

    List<Dietician> findByActive(boolean active);

    Optional<Dietician> findByNameIgnoreCase(String name);

    Optional<Dietician> findByEmailStartingWithIgnoreCase(String emailPrefix);
}
