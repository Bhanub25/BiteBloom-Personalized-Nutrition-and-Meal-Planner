package com.bitebloom.admindietician.controller;

import com.bitebloom.admindietician.entity.ChatMessage;
import com.bitebloom.admindietician.repository.ChatMessageRepository;
import com.bitebloom.admindietician.dto.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatMessageRepository chatMessageRepository;

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<List<ChatMessage>>> getHistory(
            @RequestParam String email1,
            @RequestParam String email2) {
        
        List<ChatMessage> history = chatMessageRepository.findConversation(email1, email2);
        // Sort by timestamp asc (if not sorted by MongoDB Query)
        history.sort((m1, m2) -> {
            if (m1.getTimestamp() == null) return -1;
            if (m2.getTimestamp() == null) return 1;
            return m1.getTimestamp().compareTo(m2.getTimestamp());
        });
        
        return ResponseEntity.ok(ApiResponse.success(history));
    }

    @PostMapping("/send")
    public ResponseEntity<ApiResponse<ChatMessage>> sendMessage(@RequestBody ChatMessage msg) {
        if (msg.getTimestamp() == null) {
            msg.setTimestamp(LocalDateTime.now());
        }
        msg.setRead(false);
        ChatMessage saved = chatMessageRepository.save(msg);
        return ResponseEntity.ok(ApiResponse.success(saved));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(
            @RequestParam String receiverEmail,
            @RequestParam String senderEmail) {
        long count = chatMessageRepository.countByReceiverEmailAndSenderEmailAndReadFalse(receiverEmail, senderEmail);
        return ResponseEntity.ok(ApiResponse.success(count));
    }

    @PostMapping("/mark-read")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@RequestBody Map<String, String> body) {
        String receiverEmail = body.get("receiverEmail");
        String senderEmail = body.get("senderEmail");
        
        List<ChatMessage> unread = chatMessageRepository.findByReceiverEmailAndSenderEmailAndReadFalse(receiverEmail, senderEmail);
        for (ChatMessage msg : unread) {
            msg.setRead(true);
        }
        chatMessageRepository.saveAll(unread);
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ChatMessage>> updateMessage(@PathVariable String id, @RequestBody ChatMessage updatedMsg) {
        return chatMessageRepository.findById(id).map(msg -> {
            msg.setText(updatedMsg.getText());
            ChatMessage saved = chatMessageRepository.save(msg);
            return ResponseEntity.ok(ApiResponse.success(saved));
        }).orElse(ResponseEntity.notFound().build());
    }
}
