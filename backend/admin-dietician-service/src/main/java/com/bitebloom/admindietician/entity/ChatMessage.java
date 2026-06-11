package com.bitebloom.admindietician.entity;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;

@Document(collection = "chat_messages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatMessage {

    @Id
    private String id;

    private String senderEmail;
    private String senderRole; // "USER", "DIETICIAN", "ADMIN"
    private String receiverEmail;
    private String receiverRole;

    private String text;

    private boolean read;

    private String videoSessionLink;

    @CreatedDate
    private LocalDateTime timestamp;
}
