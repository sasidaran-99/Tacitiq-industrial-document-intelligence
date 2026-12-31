package com.tacitiq.modules.ai.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.messages.*;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.beans.factory.annotation.*;
import org.springframework.stereotype.Service;
import java.util.*;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;

@Service
public class ChatService {
    private final ChatModel vertex;
    private final String key, model, provider;
    private final int timeout;
    private final boolean offline;
    private final ObjectMapper json = new ObjectMapper();
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private volatile String status = "UNTESTED";
    private final ThreadLocal<String> execution = new ThreadLocal<>();

    @Autowired
    public ChatService(Optional<ChatModel> vertex, @Value("${GEMINI_API_KEY:}") String key,
            @Value("${tacitiq.ai.model}") String model, @Value("${tacitiq.ai.provider:gemini}") String provider,
            @Value("${tacitiq.ai.timeout:15}") int timeout, @Value("${tacitiq.ai.mock-fallback:true}") boolean offline) {
        this.vertex = vertex.orElse(null);
        this.key = key.trim();
        this.provider = provider;
        this.model = model;
        this.timeout = Math.min(60, Math.max(1,timeout));
        this.offline = offline;
    }

    public ChatService(ChatModel model, boolean offline) {
        this(Optional.ofNullable(model), "", "", "vertex", 15, offline);
    }

    public boolean isMockFallback() { return offline; }
    public boolean isChatModelAvailable() {
        return "vertex".equals(provider) ? vertex != null : "gemini".equals(provider) && !key.isBlank();
    }
    public Map<String,String> state() {
        return Map.of("provider",provider,"model",model,"availability",
                offline ? "OFFLINE" : !isChatModelAvailable() ? "NOT_CONFIGURED" : status);
    }
    public void begin() { execution.remove(); }
    public String finish() {
        String mode = execution.get();
        execution.remove();
        return mode == null ? "offline" : mode;
    }

    public String generateResponse(String system, String question) {
        begin();
        if (offline || !isChatModelAvailable()) return null;
        try {
            String answer;
            if ("vertex".equals(provider)) {
                answer = vertex.call(new Prompt(List.of(new SystemMessage(system),new UserMessage(question))))
                        .getResult().getOutput().getContent();
            } else {
                if (!model.matches("[a-zA-Z0-9.-]+")) throw new IllegalArgumentException();
                String body = json.writeValueAsString(Map.of(
                    "systemInstruction", Map.of("parts",List.of(Map.of("text",system))),
                    "contents", List.of(Map.of("role","user","parts", List.of(Map.of("text",question))))));
                var request = HttpRequest.newBuilder(URI.create("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent"))
                        .timeout(Duration.ofSeconds(timeout)).header("Content-Type","application/json")
                        .header("x-goog-api-key", key).POST(HttpRequest.BodyPublishers.ofString(body)).build();
                var result = send(request);
                if (result.statusCode()==429 || result.statusCode()>=500) {
                    Thread.sleep(500);
                    result=send(request);
                }
                if (result.statusCode()!=200) {
                    status="HTTP_"+result.statusCode();
                    return null;
                }
                answer = json.readTree(result.body()).at("/candidates/0/content/parts/0/text").asText("");
            }
            if (answer == null || answer.isBlank()) { status="EMPTY"; return null; }
            status="AVAILABLE";
            execution.set("live");
            return answer;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            status="INTERRUPTED";
        } catch (Exception ex) {
            status=ex instanceof HttpTimeoutException ? "TIMEOUT" : "UNAVAILABLE";
        }
        return null;
    }

    HttpResponse<String> send(HttpRequest request) throws java.io.IOException, InterruptedException {
        return client.send(request,HttpResponse.BodyHandlers.ofString());
    }
}
