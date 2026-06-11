package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "reports")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Report {

    @Id
    private String id;

    private String title;

    private String category;

    private String size;

    private String generatedBy;

    @Builder.Default
    private int downloads = 0;

    @Builder.Default
    private String status = "Published";

    @CreatedDate
    private LocalDateTime createdAt;
}
