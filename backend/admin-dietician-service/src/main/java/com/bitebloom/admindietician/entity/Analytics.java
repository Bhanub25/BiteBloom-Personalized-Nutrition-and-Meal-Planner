package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Document(collection = "analytics")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Analytics {

    @Id
    private String id;

    private String type;

    private LocalDate recordDate;

    @Builder.Default
    private Map<String, Object> metrics = new HashMap<>();

    private String dieticianId;

    private String userId;

    @CreatedDate
    private LocalDateTime createdAt;
}
