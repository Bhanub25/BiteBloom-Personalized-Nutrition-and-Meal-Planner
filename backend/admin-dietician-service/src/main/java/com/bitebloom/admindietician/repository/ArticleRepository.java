package com.bitebloom.admindietician.repository;

import com.bitebloom.admindietician.entity.Article;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ArticleRepository extends MongoRepository<Article, String> {
}
