package com.tacitiq.modules.ai.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;

/** One ordered pipe per application. Kill on timeout so a late answer cannot reach the next request. */
final class EncoderProcess implements AutoCloseable {
    private final ScheduledExecutorService timer=Executors.newSingleThreadScheduledExecutor(r->{
        Thread t=new Thread(r,"encoder-timeout");t.setDaemon(true);return t;
    });
    private final ObjectMapper json=new ObjectMapper();
    private Process child;
    private BufferedReader reader;
    private Path script;

    synchronized float[][] vectors(List<String> texts) throws IOException {
        if(child==null || !child.isAlive()){
            if(script==null){
                script=Files.createTempFile("tiq-encoder-",".py");
                try(var input=LocalModel.class.getResourceAsStream("/local_model.py")){
                    Files.copy(input,script,StandardCopyOption.REPLACE_EXISTING);
                }
            }
            child=LocalModel.command(script,"serve").start();
            reader=child.inputReader(StandardCharsets.UTF_8);
        }
        var process=child;
        var timeout=timer.schedule(()->{process.destroyForcibly();},60,TimeUnit.SECONDS);
        try{
            var stream=child.getOutputStream();
            stream.write(json.writeValueAsBytes(texts));
            stream.write('\n');
            stream.flush();
            var line=reader.readLine();
            if(line==null || line.length()>32_000_000)throw new IOException("Encoder did not return vectors");
            return json.readValue(line,float[][].class);
        }catch(IOException|RuntimeException failure){
            process.destroyForcibly();
            child=null;
            throw failure;
        }finally{timeout.cancel(false);}
    }

    public synchronized void close() throws IOException {
        timer.shutdownNow();
        if(child!=null)child.destroyForcibly();
        if(script!=null)Files.deleteIfExists(script);
    }
}
