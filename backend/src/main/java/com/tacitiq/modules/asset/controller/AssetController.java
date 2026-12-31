package com.tacitiq.modules.asset.controller;

import com.tacitiq.modules.asset.dto.AssetDto;
import com.tacitiq.modules.asset.service.ConditionService;
import com.tacitiq.modules.asset.service.AssetService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/assets")
public class AssetController {

    private final AssetService assetService;

    private final ConditionService conditions;

    public AssetController(AssetService assetService,ConditionService conditions) {
        this.conditions=conditions;
        this.assetService = assetService;
    }

    @GetMapping
    public ResponseEntity<List<AssetDto>> getAllAssets() {
        return ResponseEntity.ok(assetService.getAllAssets());
    }

    @GetMapping("/{id}")
    public ResponseEntity<AssetDto> getAssetById(@PathVariable UUID id) {
        return ResponseEntity.ok(assetService.getAssetById(id));
    }

    @GetMapping("/tag/{tagNumber}")
    public ResponseEntity<AssetDto> getAssetByTag(@PathVariable String tagNumber) {
        return ResponseEntity.ok(assetService.getAssetByTag(tagNumber));
    }

    @GetMapping("/{id}/telemetry")
    public ResponseEntity<?> getTelemetryData(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "20") int points, @RequestParam(defaultValue="false") boolean demo) {
        if (points < 1 || points > 10000) return ResponseEntity.badRequest().build();
        if(demo)return ResponseEntity.ok().header("X-Telemetry-Source","SIMULATED")
                .body(assetService.getTelemetryData(id, points));
        var state=conditions.state(id,null);
        var data=conditions.history(id,points,state.latest()==null?null:ConditionService.Origin.valueOf(state.latest().source()));
        java.util.Collections.reverse(data);
        return ResponseEntity.ok(data.stream().map(r->{
            var row=new java.util.HashMap<String,Object>(r.values());
            row.put("timestamp",r.timestamp());
            row.put("source",r.source());
            row.put("sourceId",r.sourceId());
            row.put("units",r.units());
            return row;
        }).toList());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'PLANT_MANAGER')")
    public ResponseEntity<AssetDto> saveAsset(@Validated @RequestBody AssetDto assetDto) {
        try {
            return ResponseEntity.ok(assetService.saveAsset(assetDto));
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            return ResponseEntity.status(409).build();
        }
    }
}
