package com.tacitiq.modules.ai.agent;

import com.tacitiq.modules.asset.dto.AssetDto;
import com.tacitiq.modules.asset.service.AssetService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class RecommendationAgent {

    private static final Logger log = LoggerFactory.getLogger(RecommendationAgent.class);

    private final AssetService assetService;
    private final FailurePredictionAgent failurePredictionAgent;

    public RecommendationAgent(AssetService assetService, FailurePredictionAgent failurePredictionAgent) {
        this.assetService = assetService;
        this.failurePredictionAgent = failurePredictionAgent;
    }

    public List<Map<String, Object>> generateAssetRecommendations(UUID assetId) {
        log.info("Recommendation Agent aggregating operational indicators for asset: {}", assetId);

        AssetDto asset = assetService.getAssetById(assetId);
        Map<String, Object> prediction = failurePredictionAgent.predictFailureRisk(assetId);

        List<Map<String, Object>> recommendations = new ArrayList<>();
        double failureProb = (double) prediction.get("failureProbability30Days");

        if (failureProb > 0.5) {
            Map<String, Object> rec = new HashMap<>();
            rec.put("id", UUID.randomUUID());
            rec.put("title", "Check the simulated forecast against the equipment record");
            rec.put("category", "Maintenance");
            rec.put("rationale", "The rule-based 30-day estimate is " + Math.round(failureProb * 100)
                    + "% using generated telemetry. No live fault is established.");
            rec.put("suggestedAction", "Review the latest inspection record and applicable manual for " + asset.getTagNumber() + ".");
            rec.put("sparePartsPreorder", List.of());
            rec.put("urgency", "HIGH");
            recommendations.add(rec);
        }

        // Add compliance related recommendations if it's a critical pump/compressor
        if (asset.getAssetType().contains("Pump") || asset.getAssetType().contains("Compressor")) {
            Map<String, Object> rec = new HashMap<>();
            rec.put("id", UUID.randomUUID());
            rec.put("title", "Review LOTO Verification Checklist");
            rec.put("category", "Compliance");
            rec.put("rationale", "Equipment-type reminder only. Compliance status has not been verified.");
            rec.put("suggestedAction", "Check which approved procedure applies to " + asset.getTagNumber() + ".");
            rec.put("sparePartsPreorder", List.of());
            rec.put("urgency", "MEDIUM");
            recommendations.add(rec);
        }

        return recommendations;
    }
}
