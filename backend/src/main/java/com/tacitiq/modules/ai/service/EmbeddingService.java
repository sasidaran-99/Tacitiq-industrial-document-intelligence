package com.tacitiq.modules.ai.service;

import org.springframework.stereotype.Service;
import java.util.*;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class EmbeddingService {
    private final EncoderProcess process=new EncoderProcess();

    @jakarta.annotation.PreDestroy
    public void close() throws java.io.IOException {process.close();}

    public static final String VERSION="minilm-l6-v2-q8-1110a243";
    public List<float[]> batch(List<String> texts) {
        try {
            var vectors = process.vectors(texts);
            if (vectors.length==texts.size() && Arrays.stream(vectors).allMatch(v->v.length==768))
                return Arrays.asList(vectors);
        } catch (Exception ex) {
            org.slf4j.LoggerFactory.getLogger(getClass()).warn("Local embeddings unavailable. Text search only.");
        }
        return List.of();
    }
    // Cache vectors only. SQL visibility and document versions are checked on every request.
    private final Map<String,float[]> queries=Collections.synchronizedMap(new LinkedHashMap<>(256,.75f,true){
        protected boolean removeEldestEntry(Map.Entry<String,float[]> entry){return size()>256;}
    });
    public float[] getEmbedding(String text) {
        String key;
        try{key=HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256")
            .digest(text.getBytes(java.nio.charset.StandardCharsets.UTF_8)));}
        catch(java.security.NoSuchAlgorithmException impossible){throw new IllegalStateException(impossible);}
        var known=queries.get(key);
        if(known!=null)return known.clone();
        var vectors=batch(List.of(text));
        if(vectors.isEmpty())return null;
        queries.put(key,vectors.get(0).clone());
        return vectors.get(0);
    }
    public String toVectorString(float[] vector) { return Arrays.toString(vector); }
}
