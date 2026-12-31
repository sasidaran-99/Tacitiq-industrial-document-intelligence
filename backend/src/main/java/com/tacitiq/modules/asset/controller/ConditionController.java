package com.tacitiq.modules.asset.controller;

import com.tacitiq.modules.asset.service.ConditionService;
import com.tacitiq.modules.asset.service.ConditionService.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/assets/{id}")
public class ConditionController {
    private final ConditionService conditions;
    public ConditionController(ConditionService conditions){ this.conditions=conditions; }

    @PostMapping("/telemetry")
    @PreAuthorize("hasAnyRole('ADMIN','PLANT_MANAGER','MAINTENANCE_ENGINEER','RELIABILITY_ENGINEER')")
    public Map<String,Object> post(@PathVariable UUID id,@RequestBody Sample sample,Authentication actor) {
        return batch(id,List.of(sample),actor);
    }
    @PostMapping("/telemetry/batch")
    @PreAuthorize("hasAnyRole('ADMIN','PLANT_MANAGER','MAINTENANCE_ENGINEER','RELIABILITY_ENGINEER')")
    public Map<String,Object> batch(@PathVariable UUID id,@RequestBody List<Sample> samples,Authentication actor) {
        return conditions.ingest(id,samples,actor.getName(),actor.getAuthorities().stream()
                .anyMatch(a->Set.of("ROLE_ADMIN","ROLE_PLANT_MANAGER").contains(a.getAuthority())));
    }
    @PutMapping("/gateways/{source}")
    @PreAuthorize("hasRole('ADMIN')")
    public void bind(@PathVariable UUID id,@PathVariable String source,@RequestBody Map<String,String> body,Authentication actor){
        conditions.bind(id,source,body.get("actor"),actor.getName());
    }
    @GetMapping("/playback")
    public Object playback(@PathVariable UUID id,@RequestParam Origin source){return conditions.playback(id,source);}
    @GetMapping("/history")
    public List<Reading> history(@PathVariable UUID id,@RequestParam(defaultValue="72") int points,
                                 @RequestParam(required=false) Origin source){
        return conditions.history(id,points,source);
    }
    @GetMapping("/condition")
    public State condition(@PathVariable UUID id,@RequestParam(required=false) Origin source){
        return conditions.state(id,source);
    }
    @PutMapping("/limits")
    @PreAuthorize("hasAnyRole('ADMIN','PLANT_MANAGER')")
    public State limits(@PathVariable UUID id,@RequestBody Map<String,Limit> rules){
        return conditions.configure(id,rules);
    }
    @PostMapping("/alerts/{alert}/acknowledge")
    @PreAuthorize("hasAnyRole('ADMIN','PLANT_MANAGER','MAINTENANCE_ENGINEER','RELIABILITY_ENGINEER')")
    public void acknowledge(@PathVariable UUID id,@PathVariable UUID alert,Authentication actor){
        conditions.acknowledge(id,alert,actor.getName());
    }
}
