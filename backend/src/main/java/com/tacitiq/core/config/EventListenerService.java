package com.tacitiq.core.config;

import com.tacitiq.modules.document.dto.DocumentDto;
import com.tacitiq.modules.document.service.DocumentParserService;
import com.tacitiq.modules.document.service.DocumentService;
import com.tacitiq.modules.incident.dto.IncidentDto;
import com.tacitiq.modules.maintenance.dto.MaintenanceRecordDto;
import com.tacitiq.modules.asset.entity.Asset;
import com.tacitiq.modules.asset.repository.AssetRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import java.io.File;
import java.time.OffsetDateTime;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.Set;
import java.util.HashSet;
import java.util.UUID;
import java.util.ArrayList;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class EventListenerService {

    private static final Logger log = LoggerFactory.getLogger(EventListenerService.class);

    private final SimpMessagingTemplate messagingTemplate;
    private final DocumentParserService documentParserService;
    private final DocumentService documentService;
    private final AssetRepository assetRepository;

    public EventListenerService(
            SimpMessagingTemplate messagingTemplate,
            DocumentParserService documentParserService,
            DocumentService documentService,
            AssetRepository assetRepository) {
        this.messagingTemplate = messagingTemplate;
        this.documentParserService = documentParserService;
        this.documentService = documentService;
        this.assetRepository = assetRepository;
    }

    static List<String> section(String text, String heading) {
        List<String> values = new ArrayList<>();
        boolean reading = false;
        for (String raw : text.split("\\R")) {
            String line = raw.strip();
            if (!reading) {
                if (!line.regionMatches(true, 0, heading + ":", 0, heading.length() + 1)) continue;
                reading = true;
                line = line.substring(heading.length() + 1).strip();
                if (line.isEmpty()) continue;
            } else if (line.isBlank() || line.matches("[A-Za-z][A-Za-z /-]{1,50}:.*")) break;
            line = line.replaceFirst("^[-*•] *", "").trim();
            if (!line.isEmpty() && !values.contains(line)) values.add(line);
        }
        return values;
    }

    @TransactionalEventListener
    public void changed(com.tacitiq.modules.asset.service.ConditionService.Change event) {
        broadcastEvent("ConditionUpdated",Map.of("assetId",event.asset(),"status",event.status(),
                "sampleId",event.sample(),"source",event.origin(),"timestamp",OffsetDateTime.now().toString()));
    }

    // A fast parser can otherwise finish before the upload row is visible.
    public void handleDocumentUpload(DocumentDto event) {
        log.info("Processing document {}", event.getId());

        // Broadcast pending state to clients
        broadcastEvent("DocumentUploaded", Map.of(
                "docId", event.getId(),

                "docType", event.getDocType(),
                "status", "PROCESSING",
                "timestamp", OffsetDateTime.now().toString()
        ));

        long startTime = System.currentTimeMillis();

        try {
            File file = new File(event.getStoragePath());
            if (file.exists()) {
                documentService.updateStatus(event.getId(), "PROCESSING", 0);
                documentService.check(event.getId(),file);
                var pages = documentParserService.pages(file);
                String text = pages.stream().map(DocumentParserService.Page::text)
                        .collect(java.util.stream.Collectors.joining("\n\n"));
                var chunks = documentParserService.pieces(pages);
                documentService.progress(event.getId(), 60);
                var vectors = documentService.embed(chunks);

                // --- DYNAMIC EXTRACTION LOGIC ---

                // 1. Asset Tags & IDs mapping
                List<String> tags = new ArrayList<>();
                List<UUID> assetIds = new ArrayList<>();

                Pattern assetPattern = Pattern.compile("(?i)\\b((?:[PKEVM]|PMP|MTR|FAN|COMP|HX|VALVE|PU|TK)\\s*[-–]\\s*[0-9]{2,8}[A-Z]?)\\b");
                Matcher assetMatcher = assetPattern.matcher(text);
                while (assetMatcher.find()) {
                    String tag = assetMatcher.group(1).toUpperCase(java.util.Locale.ROOT).replaceAll("\\s+","").replace('–','-');
                    if (!tags.contains(tag)) {
                        tags.add(tag);
                        Optional<Asset> a = assetRepository.findByTagNumber(tag);
                        a.ifPresent(asset -> assetIds.add(asset.getId()));
                    }
                }
                String extractedTags = tags.isEmpty() ? "Not Found" : String.join(", ", tags);

                // 2. Equipment Type
                String equipmentType = "Not Found";
                if (text.toLowerCase().contains("pump")) {
                    equipmentType = "Pump";
                } else if (text.toLowerCase().contains("compressor")) {
                    equipmentType = "Compressor";
                } else if (text.toLowerCase().contains("exchanger")) {
                    equipmentType = "Heat Exchanger";
                } else if (text.toLowerCase().contains("motor")) {
                    equipmentType = "Motor";
                }

                // 3. Inspection Date
                String inspectionDate = "Not Found";
                Pattern datePattern = Pattern.compile("(?i)(?:inspection date|date):?\\s*([0-9]{4}-[0-9]{2}-[0-9]{2})");
                Matcher dateMatcher = datePattern.matcher(text);
                if (dateMatcher.find()) {
                    inspectionDate = dateMatcher.group(1).trim();
                } else {
                    Pattern genericDate = Pattern.compile("([0-9]{4}-[0-9]{2}-[0-9]{2})");
                    Matcher genMatcher = genericDate.matcher(text);
                    if (genMatcher.find()) {
                        inspectionDate = genMatcher.group(1).trim();
                    }
                }

                // 4. Prepared By
                String preparedBy = "Not Found";
                Pattern preparedPattern = Pattern.compile("(?i)(?:prepared by|inspector|technician):?\\s*([A-Za-z ]+)");
                Matcher prepMatcher = preparedPattern.matcher(text);
                if (prepMatcher.find()) {
                    preparedBy = prepMatcher.group(1).trim();
                }

                // 5. Risk Level
                String riskLevel = "Not Found";
                Pattern riskPattern = Pattern.compile("(?i)(?:risk level|risk):?\\s*([A-Za-z]+)");
                Matcher riskMatcher = riskPattern.matcher(text);
                if (riskMatcher.find()) {
                    riskLevel = riskMatcher.group(1).trim();
                }

                // 6. LOTO Procedure
                String lotoProcedure = "Not Found";
                Pattern lotoPattern = Pattern.compile("(?i)(?:loto procedure|loto):?\\s*(LOTO-[A-Z0-9\\-]+)");
                Matcher lotoMatcher = lotoPattern.matcher(text);
                if (lotoMatcher.find()) {
                    lotoProcedure = lotoMatcher.group(1).trim();
                } else {
                    Pattern genericLoto = Pattern.compile("(LOTO-[A-Z0-9\\-]+)");
                    Matcher genLotoMatcher = genericLoto.matcher(text);
                    if (genLotoMatcher.find()) {
                        lotoProcedure = genLotoMatcher.group(1).trim();
                    }
                }

                // 7. Maintenance SOP
                String maintenanceSop = "Not Found";
                Pattern sopPattern = Pattern.compile("(?i)(?:maintenance sop|sop):?\\s*(SOP-[A-Z0-9\\-]+)");
                Matcher sopMatcher = sopPattern.matcher(text);
                if (sopMatcher.find()) {
                    maintenanceSop = sopMatcher.group(1).trim();
                } else {
                    Pattern genericSop = Pattern.compile("(SOP-[A-Z0-9\\-]+)");
                    Matcher genSopMatcher = genericSop.matcher(text);
                    if (genSopMatcher.find()) {
                        maintenanceSop = genSopMatcher.group(1).trim();
                    }
                }

                // 8. Follow-up Interval
                String followUpInterval = "Not Found";
                Pattern followUpPattern = Pattern.compile("(?i)(?:follow-up interval|follow-up in|inspection within):?\\s*([0-9]+\\s*\\w+)");
                Matcher followUpMatcher = followUpPattern.matcher(text);
                if (followUpMatcher.find()) {
                    followUpInterval = followUpMatcher.group(1).trim();
                }

                String documentId = event.getId().toString();
                List<String> recommendedActions = section(text, "recommended actions");
                List<String> failures = section(text, "failure modes");
                String extractedFailures = failures.isEmpty() ? "Not Found" : String.join(", ", failures);
                List<String> procedures = new ArrayList<>(section(text, "procedures"));
                if (procedures.isEmpty()) {
                    if (!lotoProcedure.equals("Not Found")) procedures.add(lotoProcedure);
                    if (!maintenanceSop.equals("Not Found")) procedures.add(maintenanceSop);
                }
                String extractedProcedures = procedures.isEmpty() ? "Not Found" : String.join(", ", procedures);

                // 13. Safety Standards
                List<String> safetyList = new ArrayList<>();
                if (text.contains("OSHA")) safetyList.add("OSHA");
                if (text.contains("ISO 45001")) safetyList.add("ISO 45001");
                if (text.contains("API 610")) safetyList.add("API 610");
                if (text.contains("API 682")) safetyList.add("API 682");
                if (text.contains("IEC")) safetyList.add("IEC");
                if (text.contains("ASME")) safetyList.add("ASME");
                if (text.contains("OSHA 1910.147")) safetyList.add("OSHA 1910.147");
                if (text.contains("API 570")) safetyList.add("API 570");
                String extractedSafety = safetyList.isEmpty() ? "Not Found" : String.join(", ", safetyList);

                // 14. Work Orders
                List<String> wos = new ArrayList<>();
                Pattern woPat = Pattern.compile("WO-[0-9]+");
                Matcher woMat = woPat.matcher(text);
                while (woMat.find()) {
                    wos.add(woMat.group());
                }
                String extractedWos = wos.isEmpty() ? "Not Found" : String.join(", ", wos);

                // 15. Maintenance Intervals
                String maintenanceInterval = "Not Found";
                Pattern intervalPattern = Pattern.compile("(?i)(?:maintenance interval: *)?(\\d+ (?:days|weeks|months)|every \\d+ hours|quarterly|annual inspection|monthly|weekly|daily)");
                Matcher intervalMatcher = intervalPattern.matcher(text);
                if (intervalMatcher.find()) {
                    maintenanceInterval = intervalMatcher.group(1);
                }

                // 16. Responsible Departments
                String responsibleDept = "Not Found";
                Pattern deptPattern = Pattern.compile("(?i)responsible department: *(maintenance|operations|hse|reliability engineering|safety|engineering)");
                Matcher deptMatcher = deptPattern.matcher(text);
                if (deptMatcher.find()) {
                    String match = deptMatcher.group(1).toLowerCase();
                    if (match.contains("reliability")) responsibleDept = "Reliability Engineering";
                    else if (match.equals("hse")) responsibleDept = "HSE";
                    else responsibleDept = match.substring(0, 1).toUpperCase() + match.substring(1);
                }

                // 17. Critical Spare Parts
                List<String> sparesList = new ArrayList<>();
                if (text.toLowerCase().contains("bearing")) sparesList.add("Bearings");
                if (text.toLowerCase().contains("o-ring")) sparesList.add("O-Rings");
                if (text.toLowerCase().contains("seal")) sparesList.add("Seals");
                if (text.toLowerCase().contains("impeller")) sparesList.add("Impellers");
                if (text.toLowerCase().contains("gasket")) sparesList.add("Gaskets");
                if (text.toLowerCase().contains("coupling")) sparesList.add("Couplings");
                if (text.toLowerCase().contains("lubricant") || text.toLowerCase().contains("grease")) sparesList.add("Lubricant");
                String criticalSpareParts = sparesList.isEmpty() ? "Not Found" : String.join(", ", sparesList);

                String findings = String.join(" ", section(text, "findings"));
                if (findings.isEmpty()) findings = "Not Found";
                long processingTimeMs = System.currentTimeMillis() - startTime;

                // Format the JSON payload for extractedFindings
                Map<String, Object> jsonMap = new LinkedHashMap<>();
                jsonMap.put("docId", documentId);
                jsonMap.put("asset", extractedTags);
                jsonMap.put("equipmentType", equipmentType);
                jsonMap.put("inspectionDate", inspectionDate);
                jsonMap.put("preparedBy", preparedBy);
                jsonMap.put("riskLevel", riskLevel);
                jsonMap.put("recommendedActions", recommendedActions);
                jsonMap.put("followUpInterval", followUpInterval);
                jsonMap.put("lotoProcedure", lotoProcedure);
                jsonMap.put("maintenanceSop", maintenanceSop);
                jsonMap.put("findings", findings);
                jsonMap.put("processingTimeMs", processingTimeMs);

                // Add the new premium attributes to JSON
                jsonMap.put("safetyStandards", extractedSafety);
                jsonMap.put("maintenanceInterval", maintenanceInterval);
                jsonMap.put("responsibleDepartment", responsibleDept);
                jsonMap.put("criticalSpareParts", criticalSpareParts);
                jsonMap.put("workOrder", extractedWos);


                var facts=com.tacitiq.modules.document.service.SourceFacts.extract(pages);
                jsonMap.put("facts",facts);
                jsonMap.put("reviewRequired",facts.stream().anyMatch(f->Boolean.TRUE.equals(f.get("review"))));
                for(var fact:facts)if(!"measurement row".equals(fact.get("field")))
                    jsonMap.putIfAbsent(fact.get("field").toString(),fact.get("value").toString());
                String detected = "unknown";
                var kind = Pattern.compile("(?i)\\b(inspection report|maintenance record|technical datasheet|manual|standard operating procedure|SOP)\\b").matcher(text);
                if (kind.find()) detected = kind.group().toUpperCase(java.util.Locale.ROOT);
                jsonMap.put("detectedType",detected);
                jsonMap.put("indexMode",vectors.isEmpty() ? "text" : "hybrid");
                jsonMap.put("pages",pages.stream().map(p -> Map.of("page",p.number(),"method",p.method(),
                        "confidence",p.confidence()==null ? "not scored" : p.confidence())).toList());
                String jsonFindings = new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(jsonMap);

                // Update document status & extracted metadata in PostgreSQL
                documentService.updateStatusAndMetadata(
                        event.getId(), "DONE", chunks, vectors,
                        extractedTags, extractedFailures, extractedProcedures,
                        extractedSafety, extractedWos, jsonFindings, assetIds
                );

                broadcastEvent("DocumentProcessed", Map.of(
                        "docId", event.getId(),

                        "chunksCount", chunks.size(),
                        "status", "DONE",
                        "timestamp", OffsetDateTime.now().toString()
                ));
            } else {
                throw new IllegalArgumentException("Physical document file does not exist: " + event.getStoragePath());
            }
        } catch (Exception e) {
            log.warn("Document {} processing failed ({})",event.getId(),e.getClass().getSimpleName());
            documentService.failed(event.getId(), e instanceof java.io.IOException ? "Unreadable document or OCR unavailable" : "Processing failed");
            broadcastEvent("DocumentFailed", Map.of(
                    "docId", event.getId(),

                    "status", "FAILED",
                    "timestamp", OffsetDateTime.now().toString()
            ));
        }
    }

    @EventListener
    public void handleIncidentReported(IncidentDto event) {
        log.info("EventListener: Incident reported event received: {}", event.getId());
        broadcastEvent("IncidentReported", Map.of(
                "incidentId", event.getId(),
                "incidentType", event.getIncidentType(),
                "severity", event.getSeverity(),
                "assetId", event.getAssetId() != null ? event.getAssetId() : "N/A",
                "timestamp", OffsetDateTime.now().toString()
        ));
    }

    @EventListener
    public void handleMaintenanceCompleted(MaintenanceRecordDto event) {
        log.info("EventListener: Maintenance completed event received: {}", event.getWorkOrderNo());
        broadcastEvent("MaintenanceCompleted", Map.of(
                "workOrderNo", event.getWorkOrderNo(),
                "maintType", event.getMaintType(),
                "assetId", event.getAssetId(),
                "totalCost", event.getTotalCost(),
                "timestamp", OffsetDateTime.now().toString()
        ));
    }

    private void broadcastEvent(String eventType, Map<String, Object> payload) {
        try {
            messagingTemplate.convertAndSend("/topic/events", Map.of(
                    "eventType", eventType,
                    "payload", payload
            ));
        } catch (Exception e) {
            log.warn("Websocket broadcast failed. Clients might not be connected.", e);
        }
    }
}
