package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.Report;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ReportRepository extends MongoRepository<Report, String> {
}
