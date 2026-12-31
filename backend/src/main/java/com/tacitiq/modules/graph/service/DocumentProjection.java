package com.tacitiq.modules.graph.service;

import com.tacitiq.modules.document.entity.Document;
import java.util.Arrays;
import java.util.List;

/** Snapshot before the SQL session closes. References are not causal assertions. */
public record DocumentProjection(String id, Integer version, String title, List<String> tags,
                                 List<String> faults, List<String> procedures, String findings) {
    public static DocumentProjection from(Document d) {
        return new DocumentProjection(d.getId().toString(), d.getVersion(), d.getTitle(), values(d.getExtractedTags()),
                values(d.getExtractedFailureModes()), values(d.getExtractedProcedures()),d.getExtractedFindings());
    }

    static List<String> values(String field) {
        if (field == null) return List.of();
        return Arrays.stream(field.split(",")).map(String::trim)
                .filter(v -> !v.isBlank() && !v.equalsIgnoreCase("Not Found") && !v.equalsIgnoreCase("None"))
                .distinct().toList();
    }
}
