package com.example.userservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AppointmentDTO {
    private Long id;

    @NotBlank(message = "Dietician ID is required")
    private String dieticianId; // Reference to MongoDB Dietician ID

    @NotNull(message = "Appointment date is required")
    private LocalDateTime appointmentDate;

    private String status; // "PENDING", "APPROVED", "REJECTED"
    
    private String notes;

    @NotBlank(message = "Reason for appointment is required")
    private String reason;

    private Long userId;
    private String username;
    private String meetingId;
}
