package com.bitebloom.admindietician.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "admin_goals")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminGoal {

    @Id
    private String id;

    private String title;
    private String subtitle;
    private String description;
    private String imageUrl;
    private String categoryColor;
    private String textColor;
    private List<String> points;

    @JsonProperty("isDefault")
    private boolean isDefault;

    private String assignedTo;

    @CreatedDate
    private LocalDateTime createdAt;
}
