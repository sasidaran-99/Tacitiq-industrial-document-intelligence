package com.tacitiq.core.config;

import com.tacitiq.modules.document.service.DocumentParserService;
import com.tacitiq.modules.ai.service.QueryRouter;
import com.tacitiq.modules.ai.service.ChatService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.Prompt;
import java.nio.file.*;
import java.io.IOException;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DocumentVerificationTests {
    @Test void headingsWithoutBlankLinesStaySeparate() {
        assertEquals(List.of("Rotor rub"), EventListenerService.section(
                "Failure Modes:\r\n- Rotor rub\r\nProcedures:\r\n- S1", "failure modes"));
    }

    @Test void absentFindingsStayEmpty() {
        assertTrue(EventListenerService.section("No faults reported", "findings").isEmpty());
    }

    @Test void scanCannotFabricateAnAsset(@TempDir Path dir) throws IOException {
        Path scan = Files.createFile(dir.resolve("P-101.png"));
        assertThrows(IOException.class, () -> new DocumentParserService().extractText(scan.toFile()));
    }

    @Test void exactTagBeatsSeedPrefix() {
        assertEquals("P-1010", new QueryRouter().route("Show P-1010 health", new HashMap<>()).getTargetAssetTag());
    }

    @Test void taggedTelemetryKeepsEvidenceDuringGraphOutage() {
        var asset=new com.tacitiq.modules.asset.dto.AssetDto();
        asset.setTagNumber("P-201");
        String answer=new com.tacitiq.modules.ai.service.PromptBuilder().renderOfflineResponse(Map.of(
            "intent","TELEMETRY_ANOMALIES","targetAsset",asset,"graphFacts","Unavailable",
            "sourceText",List.of("inspection [page 2]")));
        assertTrue(answer.contains("P-201") && answer.contains("Unavailable") && answer.contains("page 2"));
        assertFalse(answer.contains("generated samples"));
    }

    @Test void noPhantomProcedureOrCitation() {
        var renderer = new com.tacitiq.modules.ai.service.PromptBuilder();
        for (String intent : List.of("DOCUMENT_PROCEDURES", "DOCUMENT_SUMMARY", "DOCUMENT_REFERENCES")) {
            String answer = renderer.renderOfflineResponse(Map.of("intent", intent));
            assertTrue(answer.contains("No matching processed documents"));
            assertFalse(answer.contains("P-101"));
        }
    }

    @Test void unavailableProviderDoesNotProduceAnAnswer() {
        ChatModel model = mock(ChatModel.class);
        when(model.call(any(Prompt.class))).thenThrow(new IllegalStateException("Provider unavailable"));
        assertNull(new ChatService(model, false).generateResponse("test", "test"));
        verify(model).call(any(Prompt.class));
    }
}
