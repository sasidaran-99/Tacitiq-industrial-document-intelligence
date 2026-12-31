package com.tacitiq.modules.dashboard.controller;

import com.tacitiq.modules.asset.service.AssetService;
import com.tacitiq.modules.incident.service.IncidentService;
import com.tacitiq.modules.knowledge.service.ExpertKnowledgeService;
import com.tacitiq.modules.document.repository.DocumentRepository;
import com.tacitiq.modules.document.entity.Document;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;
import java.util.List;
import java.util.HashMap;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final AssetService assetService;
    private final IncidentService incidentService;
    private final ExpertKnowledgeService expertKnowledgeService;
    private final DocumentRepository documentRepository;

    public DashboardController(
            AssetService assetService,
            IncidentService incidentService,
            ExpertKnowledgeService expertKnowledgeService,
            DocumentRepository documentRepository) {
        this.assetService = assetService;
        this.incidentService = incidentService;
        this.expertKnowledgeService = expertKnowledgeService;
        this.documentRepository = documentRepository;
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummaryStats() {
        var assets = assetService.getAllAssets();
        int assetCount = assets.size();
        double avgHealth = assets.stream()
                .mapToDouble(a -> a.getHealthScore())
                .average()
                .orElse(1.0);

        long activeIncidents = incidentService.getAllIncidents().stream().filter(i -> i.getClosedAt() == null).count();
        int totalKnowledge = expertKnowledgeService.getAllKnowledge().size();

        List<Document> docs = documentRepository.visible();
        int totalDocs = docs.size();
        long processedDocs = docs.stream().filter(d -> "DONE".equals(d.getEmbeddingStatus())).count();
        long graphLinks = docs.stream().mapToLong(d -> d.getRelatedAssets() != null ? d.getRelatedAssets().size() : 0).sum();
        long entities = docs.stream().filter(d -> "DONE".equals(d.getEmbeddingStatus()))
                .flatMap(d -> java.util.stream.Stream.of(d.getExtractedTags(), d.getExtractedFailureModes(),
                        d.getExtractedProcedures(), d.getExtractedWorkOrders(), d.getExtractedSafetyReferences()))
                .filter(java.util.Objects::nonNull).flatMap(field -> java.util.Arrays.stream(field.split(",")))
                .map(String::trim).filter(value -> !value.isEmpty() && !"Not Found".equals(value)).distinct().count();
        String lastDoc = docs.stream().filter(d -> d.getProcessedAt() != null)
                .max(java.util.Comparator.comparing(Document::getProcessedAt)).map(Document::getTitle).orElse("None");

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalAssets", assetCount);
        stats.put("averageHealthScore", String.format("%.2f", avgHealth));
        stats.put("activeIncidentsCount", activeIncidents);
        stats.put("complianceAuditStatus", "NOT_ASSESSED");
        stats.put("expertSubmissionsCount", totalKnowledge);
        stats.put("criticalAssetsCount", assets.stream().filter(a -> "A".equals(a.getCriticality())).count());
        
        // Document Intelligence Stats
        stats.put("totalDocuments", totalDocs);
        stats.put("processedDocuments", processedDocs);
        stats.put("extractedEntities", entities);
        stats.put("graphLinksCreated", graphLinks);
        stats.put("lastUploadedDocument", lastDoc);

        return ResponseEntity.ok(stats);
    }
}
