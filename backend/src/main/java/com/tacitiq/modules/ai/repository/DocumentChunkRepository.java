package com.tacitiq.modules.ai.repository;

import com.tacitiq.modules.ai.entity.DocumentChunk;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface DocumentChunkRepository extends JpaRepository<DocumentChunk, UUID> {

    interface Match {
        UUID getId();
        UUID getDocumentId();
        Integer getChunkIndex();
        String getContent();
        Double getScore();
    }

    @Query(value = """
            SELECT id, document_id AS "documentId", chunk_index AS "chunkIndex", content,
                   1 - (embedding <=> CAST(:vectorString AS vector)) AS score
            FROM document_chunks WHERE embedding IS NOT NULL
            ORDER BY embedding <=> CAST(:vectorString AS vector) LIMIT 10
            """, nativeQuery = true)
    List<Match> nearest(@Param("vectorString") String vectorString);

    @Query(value = """
            SELECT id, document_id AS "documentId", chunk_index AS "chunkIndex", content,
                   ts_rank_cd(to_tsvector('simple',content), plainto_tsquery('simple',:query)) AS score
            FROM document_chunks
            WHERE to_tsvector('simple',content) @@ plainto_tsquery('simple',:query)
            ORDER BY score DESC, id LIMIT 10
            """, nativeQuery = true)
    List<Match> textSearch(@Param("query") String query);

    interface Evidence {
        String getTitle();
        UUID getDocumentId();
        Integer getChunkIndex();
        String getContent();
    }

    @Query("""
            select d.title as title, c.documentId as documentId, c.chunkIndex as chunkIndex, c.content as content
            from DocumentChunk c, Document d
            where c.documentId = d.id and :asset member of d.relatedAssets and d.embeddingStatus = 'DONE'
            order by c.chunkIndex, d.processedAt desc, d.id
            """)
    List<Evidence> evidence(@Param("asset") UUID asset, org.springframework.data.domain.Pageable page);

    @Query(value = "SELECT * FROM document_chunks WHERE document_id = :documentId ORDER BY chunk_index", nativeQuery = true)
    List<DocumentChunk> findByDocumentId(@Param("documentId") UUID documentId);
}
