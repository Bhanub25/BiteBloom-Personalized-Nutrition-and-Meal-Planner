package com.example.userservice.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Entity
@Table(name = "user_goals")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Goal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, name = "goal_type")
    private String goalType; // "WEIGHT_LOSS", "MUSCLE_GAIN", "MAINTENANCE"

    @Column(name = "target_weight")
    private double targetWeight;

    @Column(name = "start_date")
    private LocalDate startDate;

    private String status; // "ACTIVE", "COMPLETED"
}
