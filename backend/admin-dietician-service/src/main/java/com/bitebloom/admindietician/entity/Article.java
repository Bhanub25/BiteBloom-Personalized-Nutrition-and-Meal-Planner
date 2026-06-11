package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "articles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Article {

    @Id
    private String id;

    private String category;
    private String categoryColor;
    private String title;
    private String description;
    private String readTime;
    private String image;
    private String content;

    @CreatedDate
    private LocalDateTime createdAt;
}
