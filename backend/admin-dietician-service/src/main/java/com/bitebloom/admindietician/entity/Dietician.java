package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "dieticians")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Dietician {

    @Id
    private String id;

    @Indexed(unique = true)
    private String email;

    private String name;

    private String password;

    private String specialty;

    private Double rating;

    @Builder.Default
    private int clients = 0;

    @Builder.Default
    private String status = "Active";

    private String imageUrl;

    @Builder.Default
    private String role = "ROLE_DIETICIAN";

    @Builder.Default
    private boolean active = true;

    @Builder.Default
    private List<String> assignedUserIds = new ArrayList<>();

    @Builder.Default
    private List<Double> clientRatings = new ArrayList<>();

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
