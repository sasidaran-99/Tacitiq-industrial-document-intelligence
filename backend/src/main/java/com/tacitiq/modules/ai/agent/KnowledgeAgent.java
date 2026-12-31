package com.tacitiq.modules.ai.agent;

import com.tacitiq.modules.ai.service.ChatService;
import com.tacitiq.modules.ai.service.ContextBuilder;
import com.tacitiq.modules.ai.service.PromptBuilder;
import com.tacitiq.modules.ai.service.QueryRouter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class KnowledgeAgent {

    private static final Logger log = LoggerFactory.getLogger(KnowledgeAgent.class);

    private final QueryRouter queryRouter;
    private final ContextBuilder contextBuilder;
    private final PromptBuilder promptBuilder;
    private final ChatService chatService;

    public KnowledgeAgent(
            QueryRouter queryRouter,
            ContextBuilder contextBuilder,
            PromptBuilder promptBuilder,
            ChatService chatService) {
        this.queryRouter = queryRouter;
        this.contextBuilder = contextBuilder;
        this.promptBuilder = promptBuilder;
        this.chatService = chatService;
    }

    public String answerQuery(String query, String userContext, Map<String, Object> chatContext) {


        // 1. Determine intent using QueryRouter
        QueryRouter.RoutingResult routing = queryRouter.route(query, chatContext);

        // 2. Fetch live data context using ContextBuilder
        Map<String, Object> data = contextBuilder.buildContext(
                routing.getIntent(), 
                routing.getTargetAssetTag(), 
                routing.isMissingAssetContext(), 
                chatContext, 
                query
        );

        if (query.matches("(?is).*\\bserial\\b.*") && data.get("sourceText") instanceof java.util.List<?> sources
                && sources.stream().noneMatch(s -> s.toString().matches("(?is).*\\bserial(?: number)?\\s*[:=].+")))
            return "Insufficient evidence. No serial number is established by the retrieved records.";

        // The model can select a passage but cannot invent a citation, instruction or diagnosis.
        if (data.get("targetAsset")!=null && !data.containsKey("rankingType") &&
                !chatService.isMockFallback() && chatService.isChatModelAvailable()
                && data.get("snippets") instanceof java.util.List<?> snippets && !snippets.isEmpty()
                && !ContextBuilder.suspicious(query) && !data.containsKey("invalidAssetTag")) {
            String selected=chatService.generateResponse(promptBuilder.buildSystemPrompt(data)
                    +"\nSelect the most relevant excerpt. Return only its one-based integer index in sourceText, or 0 if insufficient.",query);
            if(selected!=null && selected.trim().matches("[1-4]") && Integer.parseInt(selected.trim())<=snippets.size()){
                data.put("selectedExcerpt",Integer.parseInt(selected.trim()));
            }else chatService.begin();
        }
        return promptBuilder.renderOfflineResponse(data);
    }

    public String answerQuery(String query, String userContext) {
        return answerQuery(query, userContext, new ConcurrentHashMap<>());
    }
}
