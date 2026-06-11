package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.ConsultationNote;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ConsultationNoteRepository extends MongoRepository<ConsultationNote, String> {
    List<ConsultationNote> findByDieticianIdOrderByCreatedAtDesc(String dieticianId);
    List<ConsultationNote> findByClientEmailOrderByCreatedAtDesc(String clientEmail);
}
