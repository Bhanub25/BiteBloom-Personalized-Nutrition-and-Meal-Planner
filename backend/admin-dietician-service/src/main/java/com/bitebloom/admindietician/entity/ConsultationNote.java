package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Document(collection = "consultation_notes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConsultationNote {

    @Id
    private String id;

    private String dieticianId;
    private String clientEmail;
    private String clientName;
    private String type; // "Follow-up", "Progress", "Medical", "General"
    private String note;
    private LocalDate date;

    @CreatedDate
    private LocalDateTime createdAt;
}
