package com.tacitiq;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class TacitIqApplicationTests {

    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbc;

    @Test
    void chunkTableExists() {
        org.junit.jupiter.api.Assertions.assertNotNull(
                jdbc.queryForObject("select count(*) from document_chunks", Long.class));
    }

    @org.springframework.beans.factory.annotation.Autowired
    private com.tacitiq.modules.asset.service.AssetService assets;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void assetCreationPersistsTimestampsAndScore() {
        var dto = new com.tacitiq.modules.asset.dto.AssetDto(null, "P-876", "Pump", null,
                "A", 0.92, java.time.LocalDate.of(2020, 1, 1), null, "Test", "Fixture");
        var saved = assets.saveAsset(dto);
        org.junit.jupiter.api.Assertions.assertEquals(saved.getId(), assets.getAssetByTag("P-876").getId());
        org.junit.jupiter.api.Assertions.assertEquals(1L, jdbc.queryForObject(
                "select count(*) from assets where tag_number = 'P-876' and created_at is not null " +
                        "and updated_at is not null and health_score = 0.92", Long.class));
    }

    @Test
    void contextLoads() {
        // Basic context initialization verification
    }
}
