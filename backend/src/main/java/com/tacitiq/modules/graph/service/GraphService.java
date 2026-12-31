package com.tacitiq.modules.graph.service;

import com.tacitiq.modules.graph.entity.AssetNode;
import com.tacitiq.modules.graph.entity.IncidentNode;
import com.tacitiq.modules.graph.entity.FailureModeNode;
import com.tacitiq.modules.graph.entity.ProcedureNode;
import com.tacitiq.modules.graph.repository.AssetNodeRepository;
import com.tacitiq.modules.document.repository.DocumentRepository;
import com.tacitiq.modules.asset.repository.AssetRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.Optional;
import java.util.Set;
import java.util.HashSet;

@Service
public class GraphService {

    private static final Logger log = LoggerFactory.getLogger(GraphService.class);
    
    @Autowired(required=false)
    private org.neo4j.driver.Driver driver;
    private final AssetNodeRepository assetNodeRepository;
    private final DocumentRepository documentRepository;
    private final AssetRepository assetRepository;

    public GraphService(
            @Autowired(required = false) AssetNodeRepository assetNodeRepository,
            DocumentRepository documentRepository,
            AssetRepository assetRepository) {
        this.assetNodeRepository = assetNodeRepository;
        this.documentRepository = documentRepository;
        this.assetRepository = assetRepository;
    }

    public Map<String, Object> getCytoscapeData() {
        Map<String, Object> data = null;
        if (assetNodeRepository != null) {
            try {
                log.info("Fetching graph data from Neo4j...");
                List<AssetNode> assets = assetNodeRepository.findAll();
                if (!assets.isEmpty()) {
                    data = parseEntitiesToCytoscape(assets);
                }
            } catch (Exception e) {
                log.warn("Failed to fetch graph from Neo4j database. Showing SQL references only.", e);
            }
        }
        if (data == null) {
            data = Map.of("elements", List.of());
        }
        return appendDocumentNodes(data, null);
    }

    public Map<String, Object> getAssetRcaPath(String tagNumber) {
        Map<String, Object> data = null;
        if (assetNodeRepository != null) {
            try {
                log.info("Fetching RCA traversal path for asset: {}", tagNumber);
                Optional<AssetNode> assetOpt = assetNodeRepository.findByTagNumber(tagNumber);
                if (assetOpt.isPresent()) {
                    data = parseEntitiesToCytoscape(List.of(assetOpt.get()));
                }
            } catch (Exception e) {
                log.warn("Neo4j path traversal failed. Showing SQL references only.", e);
            }
        }
        if (data == null) {
            data = Map.of("elements", List.of());
        }
        return appendDocumentNodes(data, tagNumber);
    }

    private Map<String, Object> appendDocumentNodes(Map<String, Object> data, String scope) {
        List<Map<String, Object>> elements = new ArrayList<>((List<Map<String, Object>>) data.get("elements"));
        Set<String> ids = new HashSet<>();
        for (var element : elements) ids.add((String) ((Map<?, ?>) element.get("data")).get("id"));
        Map<UUID,String> assets = new HashMap<>();
        for (var asset : assetRepository.findAll()) {
            String tag = asset.getTagNumber();
            assets.put(asset.getId(), tag);
            if ((scope == null || tag.equals(scope)) && ids.add(tag))
                addNode(elements, tag, asset.getAssetType() + " " + tag, "Asset");
        }
        var docs = documentRepository.visible();
        var counts = docs.stream().collect(java.util.stream.Collectors.groupingBy(
                d -> d.getTitle(), java.util.stream.Collectors.counting()));
        Map<String,String> sources=new HashMap<>();
        Map<String,Integer> versions=new HashMap<>();
        for (var d : docs) {
            if (!"DONE".equals(d.getEmbeddingStatus())) continue;
            var references = DocumentProjection.from(d);
            Set<String> tags = new HashSet<>(references.tags());
            if (d.getRelatedAssets() != null) {
                for (UUID id : d.getRelatedAssets()) if (assets.containsKey(id)) tags.add(assets.get(id));
            }
            if (scope != null && !tags.contains(scope)) continue;
            String docId = counts.get(d.getTitle()) == 1 && !ids.contains(d.getTitle())
                    ? d.getTitle() : d.getId().toString();
            sources.put(d.getId().toString(),docId);
            versions.put(d.getId().toString(),d.getVersion());
            ids.add(docId);
            addNode(elements, docId, d.getTitle(), "Document");
            Set<String> targets = new HashSet<>();
            for (var group : Map.of("Asset", tags, "FailureMode", references.faults(),
                    "Procedure", references.procedures()).entrySet()) {
                for (String value : group.getValue()) {
                    if (value.equals(docId) || !targets.add(value)) continue;
                    if (ids.add(value)) addNode(elements, value, value, group.getKey());
                    addEdge(elements, docId, value, "REFERENCES");
                }
            }
        }
        if (driver!=null && !sources.isEmpty()) {
            try(var session=driver.session()){
                var facts=session.run("""
                    MATCH (d:Document)-[:ASSERTS]->(f:Evidence)
                    WHERE d.id IN $sources AND d.version=$versions[d.id]
                    RETURN d.id AS doc,f.key AS key,f.field AS field,f.value AS value,f.kind AS kind
                    ORDER BY doc,field LIMIT 500
                    """,Map.of("sources",new ArrayList<>(sources.keySet()),"versions",versions)).list();
                for (var fact:facts) {
                    String source=fact.get("doc").asString();
                    String field=fact.get("field").asString();
                    String id="evidence/"+source+"/"+fact.get("key").asString(field);
                    if(ids.add(id)){
                        addNode(elements,id,field+" · "+fact.get("value").asString(),"Evidence");
                        addEdge(elements,sources.get(source),id,fact.get("kind").asString());
                    }
                }
            }catch(RuntimeException unavailable){
                log.warn("Graph evidence unavailable, returning document references");
            }
        }
        return Map.of("elements", elements);
    }

    private Map<String, Object> parseEntitiesToCytoscape(List<AssetNode> assets) {
        List<Map<String, Object>> elements = new ArrayList<>();
        Map<String, Boolean> addedNodes = new HashMap<>();

        for (AssetNode a : assets) {
            String assetId = a.getTagNumber();
            if (assetId == null) assetId = a.getId();

            if (assetId != null && !addedNodes.containsKey(assetId)) {
                addedNodes.put(assetId, true);
                addNode(elements, assetId, a.getAssetType() == null ? assetId : a.getAssetType() + " " + assetId, "Asset");
            }

            if (a.getIncidents() != null) {
                for (IncidentNode i : a.getIncidents()) {
                    String incidentId = i.getId();
                    if (incidentId != null) {
                        if (!addedNodes.containsKey(incidentId)) {
                            addedNodes.put(incidentId, true);
                            addNode(elements, incidentId, i.getDescription(), "Incident");
                        }
                        addEdge(elements, assetId, incidentId, "HAS_INCIDENT");

                        FailureModeNode f = i.getFailureMode();
                        if (f != null) {
                            String fmName = f.getName();
                            if (fmName != null) {
                                if (!addedNodes.containsKey(fmName)) {
                                    addedNodes.put(fmName, true);
                                    addNode(elements, fmName, fmName, "FailureMode");
                                }
                                addEdge(elements, incidentId, fmName, "CAUSED_BY");

                                if (f.getProcedures() != null) {
                                    for (ProcedureNode p : f.getProcedures()) {
                                        String procId = p.getId();
                                        if (procId != null) {
                                            if (!addedNodes.containsKey(procId)) {
                                                addedNodes.put(procId, true);
                                                addNode(elements, procId, p.getTitle(), "Procedure");
                                            }
                                            addEdge(elements, fmName, procId, "MITIGATED_BY");
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        return Map.of("elements", elements);
    }

    private void addNode(List<Map<String, Object>> list, String id, String label, String group) {
        Map<String, Object> node = new HashMap<>();
        node.put("data", Map.of("id", id, "label", label, "type", group));
        list.add(node);
    }

    private void addEdge(List<Map<String, Object>> list, String source, String target, String rel) {
        Map<String, Object> edge = new HashMap<>();
        edge.put("data", Map.of(
                "id", source + "-" + target,
                "source", source,
                "target", target,
                "label", rel
        ));
        list.add(edge);
    }
}
