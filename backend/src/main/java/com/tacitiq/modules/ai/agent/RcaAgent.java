package com.tacitiq.modules.ai.agent;

import com.tacitiq.modules.ai.service.ChatService;
import com.tacitiq.modules.asset.service.AssetService;
import com.tacitiq.modules.graph.service.GraphService;
import com.tacitiq.modules.incident.dto.IncidentDto;
import com.tacitiq.modules.incident.service.IncidentService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class RcaAgent {

    private static final Logger log = LoggerFactory.getLogger(RcaAgent.class);

    private final ChatService chatService;
    private final AssetService assets;
    private final GraphService graphService;
    private final IncidentService incidentService;

    public RcaAgent(AssetService assets, ChatService chatService, GraphService graphService, IncidentService incidentService) {
        this.chatService = chatService;
        this.assets = assets;
        this.graphService = graphService;
        this.incidentService = incidentService;
    }

    public String analyzeIncidentRootCause(UUID incidentId) {
        IncidentDto incident=incidentService.getIncidentById(incidentId);
        if(incident.getAssetId()==null)return "Incident "+incidentId+" has no linked equipment. Insufficient evidence.";
        String tag=assets.getAssetById(incident.getAssetId()).getTagNumber();
        String record="Incident "+incidentId+" · "+incident.getIncidentType()+" · "+incident.getSeverity();
        return record+"\n\n"+knowledge.answerQuery("Investigate "+tag+" abnormal telemetry, vibration and condition","operator");
    }

    @org.springframework.beans.factory.annotation.Autowired
    private KnowledgeAgent knowledge;
}
