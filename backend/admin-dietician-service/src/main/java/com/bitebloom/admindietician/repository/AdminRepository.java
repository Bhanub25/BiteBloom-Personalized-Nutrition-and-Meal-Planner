package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.Admin;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface AdminRepository extends MongoRepository<Admin, String> {

    Optional<Admin> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<Admin> findByNameIgnoreCase(String name);

    Optional<Admin> findByEmailStartingWithIgnoreCase(String emailPrefix);
}
