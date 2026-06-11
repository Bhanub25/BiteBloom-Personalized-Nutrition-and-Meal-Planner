package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "admin_notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminNotification {

    @Id
    private String id;

    /** The user's email who triggered this notification (subscribed). */
    private String userEmail;

    /** Display message e.g. "User geetha subscribed to the Free Trial (1 Rs) plan." */
    private String message;

    /** Plan id: "basic" or "premium" */
    private String planId;

    /** When the subscription event occurred */
    private LocalDateTime createdAt;

    /** Whether the admin has dismissed/resolved this notification after assigning */
    private boolean dismissed;
}
