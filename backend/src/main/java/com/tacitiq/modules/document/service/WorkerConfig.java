package com.tacitiq.modules.document.service;

import org.springframework.context.annotation.*;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;

@Configuration
@Profile("!test")
public class WorkerConfig {
    @Bean
    public ThreadPoolTaskScheduler evidenceWorkers(){
        var pool=new ThreadPoolTaskScheduler();
        pool.setPoolSize(3);
        pool.setThreadNamePrefix("evidence-");
        return pool;
    }
}
