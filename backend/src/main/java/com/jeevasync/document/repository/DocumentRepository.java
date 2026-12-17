
package com.jeevasync.document.repository;




import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import com.jeevasync.document.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {

    long countByUserId(Long userId);

    List<Document> findAllByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<Document> findByIdAndUserId(Long id, Long userId);

    @Query("""
            SELECT d FROM Document d
            WHERE d.userId = :userId
              AND LOWER(d.originalFilename) LIKE :pattern ESCAPE '!'
            ORDER BY d.createdAt DESC
            """)
    List<Document> searchForGlobal(
            @Param("userId") Long userId,
            @Param("pattern") String pattern,
            Pageable pageable);
}
