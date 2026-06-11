package com.bitebloom.admindietician.controller;

import com.bitebloom.admindietician.entity.ConsultationNote;
import com.bitebloom.admindietician.repository.ConsultationNoteRepository;
import com.bitebloom.admindietician.security.AccountPrincipal;
import com.bitebloom.admindietician.dto.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/dietician/notes")
@RequiredArgsConstructor
@PreAuthorize("hasRole('DIETICIAN')")
public class ConsultationNoteController {

    private final ConsultationNoteRepository noteRepository;

    private AccountPrincipal currentAccount() {
        return (AccountPrincipal) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ConsultationNote>>> getMyNotes() {
        String dieticianId = currentAccount().getId();
        List<ConsultationNote> notes = noteRepository.findByDieticianIdOrderByCreatedAtDesc(dieticianId);
        return ResponseEntity.ok(ApiResponse.success(notes));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ConsultationNote>> createNote(@RequestBody ConsultationNote note) {
        note.setDieticianId(currentAccount().getId());
        if (note.getDate() == null) {
            note.setDate(LocalDate.now());
        }
        note.setCreatedAt(LocalDateTime.now());
        ConsultationNote saved = noteRepository.save(note);
        return ResponseEntity.ok(ApiResponse.success("Note created", saved));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ConsultationNote>> updateNote(
            @PathVariable String id,
            @RequestBody ConsultationNote noteDetails) {
        
        ConsultationNote note = noteRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Note not found: " + id));
        
        note.setClientEmail(noteDetails.getClientEmail());
        note.setClientName(noteDetails.getClientName());
        note.setType(noteDetails.getType());
        note.setNote(noteDetails.getNote());
        note.setDate(noteDetails.getDate() != null ? noteDetails.getDate() : note.getDate());
        
        ConsultationNote updated = noteRepository.save(note);
        return ResponseEntity.ok(ApiResponse.success("Note updated", updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteNote(@PathVariable String id) {
        noteRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Note deleted", null));
    }
}
