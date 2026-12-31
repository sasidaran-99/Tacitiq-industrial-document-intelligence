package com.tacitiq.modules.document.repository;

import com.tacitiq.modules.document.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;
import java.util.List;

@Repository
public interface DocumentRepository extends JpaRepository<Document, UUID> {
    @Override
    @org.springframework.data.jpa.repository.EntityGraph(attributePaths="relatedAssets")
    List<Document> findAll();

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths="relatedAssets")
    List<Document> findAllByUploadedBy(UUID id);
    default List<Document> visible(){
        return com.tacitiq.modules.document.service.SourceAccess.privileged()?findAll():
            findAllByUploadedBy(com.tacitiq.modules.document.service.SourceAccess.owner());
    }
    List<Document> findByExtractedTagsContainingIgnoreCase(String tag);
}
