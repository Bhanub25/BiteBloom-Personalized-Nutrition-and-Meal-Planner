package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.AdminNotification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AdminNotificationRepository extends MongoRepository<AdminNotification, String> {

    /** Find all non-dismissed notifications, newest first */
    List<AdminNotification> findByDismissedFalseOrderByCreatedAtDesc();

    /** Check if a notification already exists for a given user email (prevents duplicates) */
    boolean existsByUserEmailAndDismissedFalse(String userEmail);

    /** Find all non-dismissed notifications for a user by email */
    List<AdminNotification> findByUserEmailAndDismissedFalse(String userEmail);
}
