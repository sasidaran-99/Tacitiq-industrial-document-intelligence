package com.tacitiq.modules.ai.controller;

import com.tacitiq.modules.ai.agent.*;
import com.tacitiq.modules.ai.service.ConversationContextStore;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/agents")
public class AgentController {

    private final com.tacitiq.modules.ai.service.ChatService chat;
    private final KnowledgeAgent knowledgeAgent;
    private final RcaAgent rcaAgent;
    private final FailurePredictionAgent failurePredictionAgent;
    private final KnowledgeLossAgent knowledgeLossAgent;
    private final RecommendationAgent recommendationAgent;
    private final ConversationContextStore conversationContextStore;

    public AgentController(
            com.tacitiq.modules.ai.service.ChatService chat, KnowledgeAgent knowledgeAgent,
            RcaAgent rcaAgent,
            FailurePredictionAgent failurePredictionAgent,
            KnowledgeLossAgent knowledgeLossAgent,
            RecommendationAgent recommendationAgent,
            ConversationContextStore conversationContextStore) {
        this.chat = chat;
        this.knowledgeAgent = knowledgeAgent;
        this.rcaAgent = rcaAgent;
        this.failurePredictionAgent = failurePredictionAgent;
        this.knowledgeLossAgent = knowledgeLossAgent;
        this.recommendationAgent = recommendationAgent;
        this.conversationContextStore = conversationContextStore;
    }

    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.jdbc.core.JdbcTemplate sql;

    @PostMapping("/investigations/{id}/review")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<Void> review(@PathVariable UUID id,@RequestBody Map<String,String> body,java.security.Principal actor){
        String decision=body.get("decision"), note=body.get("note");
        if(decision==null || !java.util.Set.of("supported","disputed","needs_evidence").contains(decision) ||
            note==null || note.isBlank() || note.length()>1500)return ResponseEntity.badRequest().build();
        if(sql.update("""
            insert into investigation_reviews(investigation,actor,decision,note)
            select id,owner_name,?,? from investigations where id=? and owner_name=?
            on conflict(investigation,actor) do update set decision=excluded.decision,note=excluded.note,recorded_at=now()
            """,decision,note,id,actor.getName())==0)return ResponseEntity.notFound().build();
        sql.update("insert into operational_audit(actor,action,target,note) values(?,?,?,?)",actor.getName(),"review",id,decision);
        return ResponseEntity.noContent().build();
    }
    @GetMapping("/investigations")
    public List<Map<String,Object>> history(java.security.Principal actor) {
        return sql.queryForList("select i.id,question,answer,mode,created_at,r.decision,r.note from investigations i left join investigation_reviews r on i.id=r.investigation and r.actor=i.owner_name where owner_name=? order by created_at desc limit 30",actor.getName());
    }

    @GetMapping("/provider")
    public Map<String,String> provider() { return chat.state(); }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, String>> chat(@RequestBody Map<String, String> payload) {
        String query = payload.get("query");
        if (query == null || query.isBlank() || query.length() > 4000) {
            return ResponseEntity.badRequest().body(Map.of("error", "Query parameter is required"));
        }
        String conversationId = payload.get("conversationId");
        if (conversationId == null || conversationId.isBlank()) {
            conversationId = UUID.randomUUID().toString();
        }

        String scope = org.springframework.security.core.context.SecurityContextHolder.getContext()
                .getAuthentication().getName() + ":" + conversationId;
        Map<String, Object> context = conversationContextStore.getContext(scope);
        chat.begin();
        String answer = knowledgeAgent.answerQuery(query, "Standard Engineer Context", context);
        conversationContextStore.saveContext(scope, context);

        String mode=chat.finish();
        sql.update("insert into investigations(owner_name,question,answer,mode) values (?,?,?,?)",
                org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName(),query,answer,mode);
        return ResponseEntity.ok(Map.of("response", answer, "conversationId", conversationId, "mode", mode, "providerStatus", chat.state().get("availability")));
    }

    @PostMapping("/rca/{incidentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PLANT_MANAGER', 'RELIABILITY_ENGINEER')")
    public ResponseEntity<Map<String, String>> triggerRca(@PathVariable UUID incidentId) {
        chat.begin();
        String report = rcaAgent.analyzeIncidentRootCause(incidentId);
        if (report == null || report.isBlank()) {
            return ResponseEntity.status(503).body(Map.of("error", "RCA model unavailable. No report generated."));
        }
        String mode=chat.finish();
        UUID id=sql.queryForObject("insert into investigations(owner_name,question,answer,mode) values (?,?,?,?) returning id",UUID.class,
            org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName(),"Incident review "+incidentId,report,mode);
        return ResponseEntity.ok(Map.of("report", report,"mode",mode,"id",id.toString()));
    }

    @GetMapping("/predict/{assetId}")
    public ResponseEntity<Map<String, Object>> getPrediction(@PathVariable UUID assetId) {
        return ResponseEntity.ok(failurePredictionAgent.predictFailureRisk(assetId));
    }

    @GetMapping("/retirement-risk")
    public ResponseEntity<List<Map<String, Object>>> getRetirementRisk() {
        return ResponseEntity.ok(knowledgeLossAgent.evaluateRetirementRisk());
    }

    @GetMapping("/recommendations/{assetId}")
    public ResponseEntity<List<Map<String, Object>>> getRecommendations(@PathVariable UUID assetId) {
        return ResponseEntity.ok(recommendationAgent.generateAssetRecommendations(assetId));
    }

    @PostMapping("/voice-capture")
    public ResponseEntity<Map<String, String>> voiceCapture(@RequestBody Map<String, String> payload) {
        // Mock Whisper Speech-to-Text transcription endpoint
        String speechTranscription = payload.getOrDefault("speechText", "Inboard coupling bearing on P-101 motor component shows high surface friction.");
        return ResponseEntity.ok(Map.of(
                "transcription", speechTranscription,
                "confidence", "0.98",
                "status", "SUCCESS"
        ));
    }
}
