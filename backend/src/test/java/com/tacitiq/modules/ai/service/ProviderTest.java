package com.tacitiq.modules.ai.service;
import java.net.http.*;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProviderTest {
    @Test void mockHttpContract() throws Exception {
        var client=spy(new ChatService(Optional.empty(),"fixture","test-model","gemini",5,false));
        HttpResponse<String> transientFailure=mock(HttpResponse.class),success=mock(HttpResponse.class);
        when(transientFailure.statusCode()).thenReturn(503);
        when(success.statusCode()).thenReturn(200);
        when(success.body()).thenReturn("{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"contract fixture\"}]}}]}");
        doReturn(transientFailure,success).when(client).send(any());
        assertEquals("contract fixture",client.generateResponse("test","request"));
        verify(client,times(2)).send(any());
    }
    @Test void timeoutFallsBackWithoutRetry() throws Exception {
        var client=spy(new ChatService(Optional.empty(),"fixture","test-model","gemini",5,false));
        doThrow(new HttpTimeoutException("timeout")).when(client).send(any());
        assertNull(client.generateResponse("test","request"));
        assertEquals("offline",client.finish());
        assertEquals("TIMEOUT",client.state().get("availability"));
        verify(client).send(argThat(request -> request.timeout().orElseThrow().toSeconds()==5));
    }
    @Test void deniedIsNotRetried() throws Exception {
        var client=spy(new ChatService(Optional.empty(),"fixture","test-model","gemini",5,false));
        HttpResponse<String> denied=mock(HttpResponse.class);
        when(denied.statusCode()).thenReturn(403);
        doReturn(denied).when(client).send(any());
        assertNull(client.generateResponse("test","request"));
        assertEquals("offline",client.finish());
        assertEquals("HTTP_403",client.state().get("availability"));
        verify(client).send(any());
    }
}
