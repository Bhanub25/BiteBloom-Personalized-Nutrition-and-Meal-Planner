package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.ChatMessage;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ChatMessageRepository extends MongoRepository<ChatMessage, String> {
    
    @org.springframework.data.mongodb.repository.Query("{$or: [ {senderEmail: ?0, receiverEmail: ?1}, {senderEmail: ?1, receiverEmail: ?0} ]}")
    List<ChatMessage> findConversation(String email1, String email2);
            
    long countByReceiverEmailAndSenderEmailAndReadFalse(String receiverEmail, String senderEmail);
    
    List<ChatMessage> findByReceiverEmailAndSenderEmailAndReadFalse(String receiverEmail, String senderEmail);

    List<ChatMessage> findByReceiverEmailAndReadFalse(String receiverEmail);
    
    long countByReadFalse();
}
