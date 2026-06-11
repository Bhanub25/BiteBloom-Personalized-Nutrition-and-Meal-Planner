package com.example.userservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDTO {
    private Long id;
    private String username;
    private String email;
    private String role;
    private boolean blocked;
    private String activeGoal;
    private String bmi;
    private Double weight;
    private Double height;
    private Integer age;
    private Double startingWeight;
    private Double targetWeight;
    private LocalDateTime createdAt;
    private LocalDateTime lastSeen;
    private String condition;
    private boolean subscribed;
    private String planId;
}
