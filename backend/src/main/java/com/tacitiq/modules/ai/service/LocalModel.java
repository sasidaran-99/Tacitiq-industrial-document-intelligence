package com.tacitiq.modules.ai.service;

import com.fasterxml.jackson.databind.*;
import java.io.*;
import java.nio.file.*;
import java.util.concurrent.*;

public final class LocalModel {
    private static final Semaphore slots = new Semaphore(2, true);
    private LocalModel() {}
    static ProcessBuilder command(Path script,String operation){
            var env = System.getenv();
            var builder = new ProcessBuilder(env.getOrDefault("TACITIQ_PYTHON","python"),
                    script.toString(),operation,env.getOrDefault("TACITIQ_MODELS","models"))
                    .redirectError(ProcessBuilder.Redirect.DISCARD);
            builder.environment().keySet().removeIf(k -> !k.matches("(?i)(PATH|SYSTEMROOT|TEMP|TMP|TMPDIR|WINDIR|PYTHONPATH|VIRTUAL_ENV|HOME|USERPROFILE|APPDATA|LOCALAPPDATA|LANG|LC_ALL|LD_LIBRARY_PATH)"));
            builder.environment().put("PYTHONNOUSERSITE","1");
            builder.environment().put("OMP_NUM_THREADS","1");
            builder.environment().put("TOKENIZERS_PARALLELISM","false");
            return builder;
    }
    public static JsonNode run(String operation, Object payload) throws IOException {
        Path dir = Files.createTempDirectory("tiq-local-");
        Path script = dir.resolve("local.py"), out = dir.resolve("result");
        Process process = null;
        boolean acquired = false;
        try (InputStream in = LocalModel.class.getResourceAsStream("/local_model.py")) {
            acquired = slots.tryAcquire(30, TimeUnit.SECONDS);
            if (!acquired) throw new IOException("Processor busy");
            Files.copy(in, script);
            var mapper = new ObjectMapper();
            var builder=command(script,operation).redirectOutput(out.toFile());
            process = builder.start();
            try (var input = process.getOutputStream()) { mapper.writeValue(input,payload); }
            if (!process.waitFor(60,TimeUnit.SECONDS) || process.exitValue()!=0 || Files.size(out)>32_000_000)
                throw new IOException("Local " + operation + " unavailable or unreadable input");
            return mapper.readTree(out.toFile());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IOException("Processing interrupted",ex);
        } finally {
            if(process!=null && process.isAlive()){
                process.descendants().forEach(ProcessHandle::destroyForcibly);
                process.destroyForcibly();
                try{process.waitFor(3,TimeUnit.SECONDS);}catch(InterruptedException ex){Thread.currentThread().interrupt();}
            }
            if (acquired) slots.release();
            Files.deleteIfExists(script);
            Files.deleteIfExists(out);
            Files.deleteIfExists(dir);
        }
    }
}
