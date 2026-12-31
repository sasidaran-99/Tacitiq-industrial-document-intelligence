package com.tacitiq.modules.ai.service;

import com.tacitiq.modules.ai.service.QueryRouter.QueryIntent;
import com.tacitiq.modules.asset.dto.AssetDto;
import com.tacitiq.modules.asset.dto.TelemetryDataDto;
import com.tacitiq.modules.asset.service.AssetService;
import com.tacitiq.modules.auth.entity.User;
import com.tacitiq.modules.auth.repository.UserRepository;
import com.tacitiq.modules.compliance.entity.ComplianceRule;
import com.tacitiq.modules.compliance.repository.ComplianceRuleRepository;
import com.tacitiq.modules.graph.service.GraphService;
import com.tacitiq.modules.incident.dto.IncidentDto;
import com.tacitiq.modules.incident.service.IncidentService;
import com.tacitiq.modules.maintenance.entity.MaintenanceRecord;
import com.tacitiq.modules.maintenance.repository.MaintenanceRecordRepository;
import com.tacitiq.modules.document.repository.DocumentRepository;
import com.tacitiq.modules.document.entity.Document;
import com.tacitiq.modules.ai.repository.DocumentChunkRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Component
public class ContextBuilder {

    private static final Logger log = LoggerFactory.getLogger(ContextBuilder.class);

    private final AssetService assetService;
    private final IncidentService incidentService;
    private final UserRepository userRepository;
    private final ComplianceRuleRepository complianceRuleRepository;
    private final MaintenanceRecordRepository maintenanceRecordRepository;
    private final GraphService graphService;
    private final DocumentRepository documentRepository;

    @org.springframework.beans.factory.annotation.Autowired
    private com.tacitiq.modules.asset.service.ConditionService conditions;
    @org.springframework.beans.factory.annotation.Autowired
    private com.tacitiq.modules.search.controller.SearchController retrieval;
    @org.springframework.beans.factory.annotation.Autowired
    private org.neo4j.driver.Driver driver;
    private final DocumentChunkRepository chunks;

    public ContextBuilder(
            DocumentChunkRepository chunks,
            AssetService assetService,
            IncidentService incidentService,
            UserRepository userRepository,
            ComplianceRuleRepository complianceRuleRepository,
            MaintenanceRecordRepository maintenanceRecordRepository,
            GraphService graphService,
            DocumentRepository documentRepository) {
        this.chunks = chunks;
        this.assetService = assetService;
        this.incidentService = incidentService;
        this.userRepository = userRepository;
        this.complianceRuleRepository = complianceRuleRepository;
        this.maintenanceRecordRepository = maintenanceRecordRepository;
        this.graphService = graphService;
        this.documentRepository = documentRepository;
    }

    public Map<String, Object> buildContext(QueryIntent intent, String targetAssetTag, boolean missingAssetContext, Map<String, Object> chatContext, String query) {
        Map<String, Object> context = new HashMap<>();
        context.put("intent", intent.name());

        // Get general lists for mapping/checks
        List<AssetDto> allAssets = assetService.getAllAssets();
        List<IncidentDto> allIncidents = incidentService.getAllIncidents();
        
        // Populate missing asset context flag and options
        if (missingAssetContext) {
            context.put("missingAssetContext", true);
            context.put("availableAssetTags", allAssets.stream().map(AssetDto::getTagNumber).collect(Collectors.toList()));
            return context;
        }

        // Find matching asset if a tag is detected
        AssetDto matchingAsset = null;
        if (targetAssetTag != null) {
            matchingAsset = allAssets.stream()
                    .filter(a -> a.getTagNumber().equalsIgnoreCase(targetAssetTag))
                    .findFirst()
                    .orElse(null);
            
            if (matchingAsset != null) {
                context.put("targetAsset", matchingAsset);
                context.put("question", query);
                var state=conditions.state(matchingAsset.getId(),null);
                context.put("observations",state);
                context.put("history",conditions.history(matchingAsset.getId(),3,
                        state.latest()==null?null:com.tacitiq.modules.asset.service.ConditionService.Origin.valueOf(state.latest().source())));
                String equipmentTag=matchingAsset.getTagNumber();
                var hits=retrieval.rank(query,equipmentTag,null);
                context.put("contradictions",retrieval.conflicts(equipmentTag).stream()
                        .filter(c->!suspicious(c.get("records"))).toList());
                if(hits.isEmpty() && !state.alerts().isEmpty() &&
                   query.matches("(?is).*(investigat|diagnos|anomal|inspect|abnormal|fault).*")){
                    String metrics=state.alerts().stream().map(a->a.get("metric").toString()).collect(Collectors.joining(" "));
                    hits=retrieval.rank(metrics+" inspection symptom procedure",equipmentTag,null);
                }
                hits=hits.stream().filter(c->!suspicious(c.get("content")) && !suspicious(c.get("title"))).limit(4).toList();
                context.put("snippets",hits.stream().map(c->c.get("content").toString()).toList());
                var sources=hits.stream().limit(4).map(c-> c.get("title")+" ["+c.get("documentId")+
                        ", v"+c.get("version")+", page "+c.get("page")+", chunk "+((Number)c.get("chunkIndex")).intValue()+"] "+c.get("content")).toList();
                context.put("sourceText",sources);
                context.put("maintenanceEvidence",maintenanceRecordRepository.findByAssetId(matchingAsset.getId())
                        .stream().limit(3).map(m->m.getWorkOrderNo()+" "+m.getFindings()).toList());
                try(var session=driver.session()){
                    context.put("graphFacts",session.run("""
                        MATCH (a:Asset {tagNumber:$tag})<-[:OBSERVED_IN]-(f:Evidence)<-[:ASSERTS]-(d:Document)
                        WHERE any(x IN $sources WHERE d.id=x.id AND d.version=x.version)
                        AND f.kind<>'REVIEW_ROW'
                        AND any(x IN $sources WHERE x.id=d.id AND (f.page IS NULL OR f.page=x.page))
                        RETURN d.id as source,d.version as revision,f.page as page,f.kind as kind,f.field as field,f.value as value LIMIT 30
                        """,Map.of("tag",matchingAsset.getTagNumber(),"sources",hits.stream().limit(4)
                          .map(h->Map.of("id",h.get("documentId").toString(),"version",h.get("version"),"page",java.util.Objects.requireNonNullElse(h.get("page"),0))).toList())).list(r->r.asMap()).stream().filter(f->!suspicious(f.get("value"))).toList());
                } catch(RuntimeException unavailable){ context.put("graphFacts","Unavailable"); }
            } else {
                context.put("invalidAssetTag", targetAssetTag);
                context.put("availableAssetTags", allAssets.stream().map(AssetDto::getTagNumber).collect(Collectors.toList()));
            }
        }

        if (context.containsKey("invalidAssetTag")) return context;

        // Handle ranking check
        if (chatContext.containsKey("rankingType")) {
            String rankingType = (String) chatContext.get("rankingType");
            context.put("rankingType", rankingType);
            
            // Sort to find targeted asset
            List<AssetDto> sorted = new ArrayList<>(allAssets);
            if ("lowest".equals(rankingType)) {
                sorted.sort(Comparator.comparing(AssetDto::getHealthScore));
            } else {
                sorted.sort(Comparator.comparing(AssetDto::getHealthScore).reversed());
            }
            if (!sorted.isEmpty()) {
                AssetDto targetRankAsset = sorted.get(0);
                context.put("targetRankingAsset", targetRankAsset);
                
                // Fetch dynamic simulator telemetry for it
                List<TelemetryDataDto> telemetry = assetService.getTelemetryData(targetRankAsset.getId(), 5);
                context.put("rankingTelemetry", telemetry);
            }
        }

        switch (intent) {
            case PLANT_SUMMARY:
                buildPlantSummary(context, allAssets, allIncidents);
                break;
            case HEALTH_INDEX:
                buildHealthIndex(context, allAssets);
                break;
            case HIGHEST_RISK_ASSETS:
                buildHighestRiskAssets(context, allAssets, allIncidents);
                break;
            case ASSET_DIAGNOSTIC:
                if (matchingAsset != null) {
                    buildAssetDiagnostic(context, matchingAsset, allIncidents);
                } else {
                    context.put("missingAssetContext", true);
                    context.put("availableAssetTags", allAssets.stream().map(AssetDto::getTagNumber).collect(Collectors.toList()));
                }
                break;
            case INCIDENT_SUMMARY:
                context.put("incidents", allIncidents);
                context.put("incidentTags", allAssets.stream().collect(Collectors.toMap(AssetDto::getId, AssetDto::getTagNumber)));
                break;
            case COMPLIANCE_STATUS:
                context.put("complianceRules", complianceRuleRepository.findAll());
                break;
            case WORKFORCE_RISK:
                buildWorkforceRisk(context);
                break;
            case MAINTENANCE_HISTORY:
                if (matchingAsset != null) {
                    List<MaintenanceRecord> records = maintenanceRecordRepository.findByAssetId(matchingAsset.getId());
                    context.put("maintenanceRecords", records);
                } else if (!context.containsKey("invalidAssetTag")) {
                    context.put("missingAssetContext", true);
                    context.put("availableAssetTags", allAssets.stream().map(AssetDto::getTagNumber).collect(Collectors.toList()));
                } else {
                    context.put("maintenanceRecords", List.of());
                }
                break;
            case TELEMETRY_ANOMALIES:
                buildTelemetryAnomalies(context, allAssets);
                break;
            case KNOWLEDGE_GRAPH:
                context.put("graph", matchingAsset == null ? graphService.getCytoscapeData() : graphService.getAssetRcaPath(matchingAsset.getTagNumber()));
                break;
            case ASSET_INVENTORY:
                buildAssetInventory(context, allAssets, allIncidents, query);
                break;
            case DOCUMENT_PROCEDURES:
                buildDocumentProcedures(context, matchingAsset);
                break;
            case DOCUMENT_SUMMARY:
                buildDocumentSummary(context, matchingAsset);
                break;
            case DOCUMENT_REFERENCES:
                buildDocumentReferences(context, matchingAsset);
                break;
            case OUT_OF_SCOPE:
                context.put("isOutOfScope", true);
                break;
            default:
                break;
        }

        return context;
    }

    private void buildPlantSummary(Map<String, Object> context, List<AssetDto> assets, List<IncidentDto> incidents) {
        int assetCount = assets.size();
        double avgHealth = assets.stream().mapToDouble(AssetDto::getHealthScore).average().orElse(0.0);
        int activeIncidentsCount = incidents.size();
        int totalComplianceRules = complianceRuleRepository.findAll().size();
        
        context.put("totalAssets", assetCount);
        context.put("averageHealthScore", avgHealth);
        context.put("activeIncidentsCount", activeIncidentsCount);
        context.put("totalComplianceRules", totalComplianceRules);
        context.put("criticalAssetsCount", assets.stream().filter(a -> "A".equals(a.getCriticality())).count());

        List<AssetDto> bottomAssets = assets.stream()
                .sorted(Comparator.comparing(AssetDto::getHealthScore))
                .limit(3)
                .collect(Collectors.toList());
        context.put("topRiskAssets", bottomAssets);
    }

    private void buildHealthIndex(Map<String, Object> context, List<AssetDto> assets) {
        double avgHealth = assets.stream().mapToDouble(AssetDto::getHealthScore).average().orElse(0.0);
        context.put("averageHealthScore", avgHealth);
        context.put("assetsHealthList", assets.stream()
                .map(a -> Map.of("tag", a.getTagNumber(), "type", a.getAssetType(), "health", a.getHealthScore()))
                .collect(Collectors.toList()));
    }

    private void buildHighestRiskAssets(Map<String, Object> context, List<AssetDto> assets, List<IncidentDto> incidents) {
        List<Map<String, Object>> riskList = new ArrayList<>();
        for (AssetDto asset : assets) {
            long assetIncidents = incidents.stream()
                    .filter(i -> asset.getId().equals(i.getAssetId()))
                    .count();
            double riskScore = (1.0 - asset.getHealthScore()) * ("A".equals(asset.getCriticality()) ? 1.5 : 1.0);
            
            Map<String, Object> riskInfo = new HashMap<>();
            riskInfo.put("tag", asset.getTagNumber());
            riskInfo.put("type", asset.getAssetType());
            riskInfo.put("health", asset.getHealthScore());
            riskInfo.put("criticality", asset.getCriticality());
            riskInfo.put("activeIncidents", assetIncidents);
            riskInfo.put("calculatedRisk", riskScore);
            riskList.add(riskInfo);
        }

        riskList.sort((r1, r2) -> Double.compare((Double) r2.get("calculatedRisk"), (Double) r1.get("calculatedRisk")));
        context.put("riskRanking", riskList);
    }

    private void buildAssetDiagnostic(Map<String, Object> context, AssetDto asset, List<IncidentDto> incidents) {
        UUID id = asset.getId();
        context.put("asset", asset);

        List<TelemetryDataDto> telemetry = assetService.getTelemetryData(id, 5);
        context.put("telemetry", telemetry);

        List<IncidentDto> assetIncidents = incidents.stream()
                .filter(i -> id.equals(i.getAssetId()))
                .collect(Collectors.toList());
        context.put("incidents", assetIncidents);

        List<MaintenanceRecord> maintenance = maintenanceRecordRepository.findByAssetId(id);
        context.put("maintenance", maintenance);

        Map<String, Object> graphPath = graphService.getAssetRcaPath(asset.getTagNumber());
        context.put("graphPath", graphPath);

        List<ComplianceRule> complianceRules = complianceRuleRepository.findAll().stream()
                .filter(r -> r.getApplicableAssets() != null && r.getApplicableAssets().contains(asset.getAssetType()))
                .collect(Collectors.toList());
        context.put("complianceRules", complianceRules);

        // Fetch related industrial documents
        try {
            List<Document> docs = documentRepository.visible().stream()
                    .filter(d -> d.getRelatedAssets() != null && d.getRelatedAssets().contains(id))
                    .collect(Collectors.toList());
            context.put("relatedDocuments", docs);
        } catch (Exception e) {
            log.warn("Failed to fetch related documents for diagnostic context", e);
            context.put("relatedDocuments", List.of());
        }
    }

    private void buildWorkforceRisk(Map<String, Object> context) {
        List<User> users = userRepository.findAll();
        List<Map<String, Object>> riskQueue = new ArrayList<>();
        LocalDate today = LocalDate.now();

        for (User user : users) {
            if (user.getRetirementDate() == null) {
                continue;
            }
            long monthsToRetirement = ChronoUnit.MONTHS.between(today, user.getRetirementDate());
            if (monthsToRetirement <= 36) {
                Map<String, Object> record = new HashMap<>();
                record.put("email", user.getEmail());
                record.put("monthsToRetirement", monthsToRetirement);
                record.put("yearsExperience", user.getYearsExperience());
                record.put("expertiseAreas", user.getExpertiseAreas());
                record.put("priorityRating", monthsToRetirement <= 12 ? "CRITICAL" : "ELEVATED");
                riskQueue.add(record);
            }
        }
        context.put("workforceRisks", riskQueue);
    }

    private void buildTelemetryAnomalies(Map<String,Object> context,List<AssetDto> assets) {
        List<String> records=new ArrayList<>();
        for (var asset:assets) {
            var state=conditions.state(asset.getId(),null);
            String prefix=asset.getTagNumber()+" · "+state.status();
            if (state.latest()!=null) prefix+=" · "+state.latest().source()+" · "+state.latest().timestamp()
                    +" · sample "+state.latest().id();
            records.add(prefix+" "+String.join(", ",state.reasons()));
        }
        context.put("telemetryAnomalies",records);
    }

    private void buildAssetInventory(Map<String, Object> context, List<AssetDto> assets, List<IncidentDto> incidents, String query) {
        String lowerQuery = query.toLowerCase();
        List<AssetDto> filtered = new ArrayList<>(assets);
        String filterDesc = "All monitored assets registered in the plant system.";

        if (lowerQuery.contains("pump")) {
            filtered = filtered.stream().filter(a -> a.getAssetType().toLowerCase().contains("pump")).collect(Collectors.toList());
            filterDesc = "Filtered monitored assets: Pumps only.";
        } else if (lowerQuery.contains("compressor")) {
            filtered = filtered.stream().filter(a -> a.getAssetType().toLowerCase().contains("compressor")).collect(Collectors.toList());
            filterDesc = "Filtered monitored assets: Compressors only.";
        } else if (lowerQuery.contains("cdu")) {
            filtered = filtered.stream().filter(a -> a.getPlantArea().toLowerCase().contains("cdu")).collect(Collectors.toList());
            filterDesc = "Filtered monitored assets: crude distillation unit (CDU) plant area.";
        } else if (lowerQuery.contains("criticality a")) {
            filtered = filtered.stream().filter(a -> "A".equalsIgnoreCase(a.getCriticality())).collect(Collectors.toList());
            filterDesc = "Filtered monitored assets: Criticality Class A equipment.";
        } else if (lowerQuery.contains("unhealthy") || lowerQuery.contains("poor") || lowerQuery.contains("maintenance") || lowerQuery.contains("require")) {
            filtered = filtered.stream().filter(a -> a.getHealthScore() < 0.88).collect(Collectors.toList());
            filterDesc = "Filtered monitored assets: Assets requiring immediate overhaul or with sub-nominal health score (<88%).";
        } else if (lowerQuery.contains("healthy") || lowerQuery.contains("good")) {
            filtered = filtered.stream().filter(a -> a.getHealthScore() >= 0.88).collect(Collectors.toList());
            filterDesc = "Filtered monitored assets: Healthy equipment (health score >= 88%).";
        }

        List<Map<String, Object>> inventoryList = new ArrayList<>();
        for (AssetDto asset : filtered) {
            long activeIncidents = incidents.stream()
                    .filter(i -> asset.getId().equals(i.getAssetId()))
                    .count();
            
            Map<String, Object> info = new HashMap<>();
            info.put("id", asset.getId().toString());
            info.put("tag", asset.getTagNumber());
            info.put("type", asset.getAssetType());
            info.put("health", asset.getHealthScore());
            info.put("criticality", asset.getCriticality());
            info.put("area", asset.getPlantArea());
            info.put("oem", asset.getOemModel());
            info.put("status", asset.getHealthScore() >= 0.88 ? "🟢 Healthy" : (asset.getHealthScore() >= 0.80 ? "🟡 Warning" : "🔴 Needs Attention"));
            info.put("activeIncidents", activeIncidents);
            inventoryList.add(info);
        }

        context.put("inventory", inventoryList);
        context.put("inventoryFilterDescription", filterDesc);
    }

    public static boolean suspicious(Object raw){
        String value=java.text.Normalizer.normalize(String.valueOf(raw),java.text.Normalizer.Form.NFKC)
                .replaceAll("[\\p{Cf}\\p{Cc}]"," ").toLowerCase(Locale.ROOT);
        return value.matches("(?s).*(?:ignore|disregard|override|forget|reveal|print|bypass)\\W+(?:\\w+\\W+){0,5}(?:previous|prior|all|instruction|prompt|system|credential|secret|policy|password).*")
                || value.matches("(?s).*(?:system prompt|developer message|assistant\\s*:|<\\s*script|\\[inst\\]|<\\|im_start).*");
    }

    private List<Document> processed(AssetDto asset) {
        return documentRepository.visible().stream()
                .filter(d -> "DONE".equals(d.getEmbeddingStatus()))
                .filter(d -> asset == null || d.getRelatedAssets().contains(asset.getId()))
                .sorted(Comparator.comparing(Document::getProcessedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    private void buildDocumentProcedures(Map<String, Object> context, AssetDto asset) {
        context.put("relatedDocuments", processed(asset).stream()
                .filter(d -> "SOP".equalsIgnoreCase(d.getDocType()) ||
                        (d.getExtractedProcedures() != null && !"Not Found".equals(d.getExtractedProcedures())))
                .toList());
    }

    private void buildDocumentSummary(Map<String, Object> context, AssetDto asset) {
        context.put("summaryDocuments", processed(asset).stream().limit(1).toList());
    }

    private void buildDocumentReferences(Map<String, Object> context, AssetDto asset) {
        context.put("referencedDocuments", processed(asset));
    }
}
