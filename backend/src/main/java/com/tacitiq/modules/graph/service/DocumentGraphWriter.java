package com.tacitiq.modules.graph.service;

import java.util.Map;
import org.neo4j.driver.Driver;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class DocumentGraphWriter {
    private static final Logger log = LoggerFactory.getLogger(DocumentGraphWriter.class);
    private final Driver driver;

    private final org.springframework.jdbc.core.JdbcTemplate sql;

    public DocumentGraphWriter(Driver driver,org.springframework.jdbc.core.JdbcTemplate sql) {
        this.sql=sql;
        this.driver = driver;
    }

    public synchronized void alerts(java.util.UUID asset) {
        try(var session=driver.session()) {
            var rows=sql.queryForList("""
                select a.tag_number as tag,c.id::text as id,c.metric,c.severity,c.origin,
                       c.sample_id::text as sample,c.observed_at::text as observed,c.resolved_at::text as resolved,
                       c.acknowledged_by is not null as acknowledged
                from condition_alerts c join assets a on a.id=c.asset_id where a.id=?
                """,asset);
            session.run("""
                UNWIND $rows AS row
                MERGE (a:Asset {tagNumber:row.tag})
                ON CREATE SET a.id=randomUUID(), a.source='telemetry'
                MERGE (n:ConditionAlert {id:row.id})
                SET n+=row
                MERGE (n)-[:OBSERVED_IN]->(a)
                """,Map.of("rows",rows)).consume();
        }
    }

    private void clean(org.neo4j.driver.TransactionContext tx,String id) {
        tx.run("MATCH (f:Evidence {documentId:$id}) DETACH DELETE f",Map.of("id",id)).consume();
        tx.run("MATCH (d:Document {id:$id}) DETACH DELETE d",Map.of("id",id)).consume();
    }
    private void prune(org.neo4j.driver.TransactionContext tx) {
        tx.run("""
            MATCH (n) WHERE n.source='document' AND (n:Asset OR n:FailureMode OR n:Procedure)
            AND NOT (n)--() DELETE n
            """).consume();
    }
    public synchronized void remove(String id){
        try(var session=driver.session()){
            session.executeWriteWithoutResult(tx->{clean(tx,id);prune(tx);});
        }
    }

    public synchronized void project(DocumentProjection doc) {
        try (var session = driver.session()) {
            var facts = new java.util.ArrayList<Map<String,Object>>();
            var fields = new com.fasterxml.jackson.databind.ObjectMapper().readTree(doc.findings());
            fields.fields().forEachRemaining(entry -> {
                String name=entry.getKey();
                for(var fact:fields.path("facts"))if(name.equals(fact.path("field").asText()))return;
                String kind=switch(name) {
                    case "manufacturer" -> "MANUFACTURED_BY";
                    case "component" -> "HAS_COMPONENT";
                    case "fault code","alarm code" -> "ASSOCIATED_WITH_FAULT";
                    case "symptom" -> "HAS_SYMPTOM";
                    case "procedure","maintenanceSop" -> "HAS_PROCEDURE";
                    case "detectedType" -> "DOCUMENT_TYPE";
                    case "model","serial","serial number","capacity","flow rate","rated power","maintenanceInterval" -> "HAS_SPECIFICATION";
                    default -> name.endsWith("pressure") || name.endsWith("temperature") || name.endsWith("limit")
                            ? "HAS_SPECIFICATION" : "";
                };
                String value=entry.getValue().asText();
                if(!kind.isEmpty() && !value.isBlank() && !"Not Found".equals(value) && !"unknown".equals(value))
                    facts.add(Map.of("kind",kind,"field",name,"value",value,"key",name));
            });
            for(var fact:fields.path("facts")){
                String name=fact.path("field").asText();
                String kind=switch(name){
                    case "manufacturer" -> "MANUFACTURED_BY";
                    case "component" -> "HAS_COMPONENT";
                    case "fault code","alarm code" -> "ASSOCIATED_WITH_FAULT";
                    case "symptom" -> "HAS_SYMPTOM";
                    case "procedure" -> "HAS_PROCEDURE";
                    case "measurement row" -> "REVIEW_ROW";
                    default -> "HAS_SPECIFICATION";
                };
                facts.add(Map.of("field",name,"kind",kind,"value",fact.path("value").asText(),
                    "key",name+"/"+fact.path("page").asInt()+"/"+fact.path("line").asInt(),
                    "page",fact.path("page").asInt(),"review",fact.path("review").asBoolean()));
            }
            session.executeWriteWithoutResult(tx->{
            clean(tx,doc.id());
            tx.run("""
                MERGE (d:Document {id: $id})
                SET d.title = $title,d.version=$version
                WITH d
                FOREACH (fact IN $facts |
                    MERGE (f:Evidence {documentId:$id,key:fact.key})
                    SET f.value=fact.value,f.kind=fact.kind,f.field=fact.field,f.page=fact.page,f.review=fact.review,f.version=$version
                    MERGE (d)-[:ASSERTS]->(f))

                FOREACH (tag IN $tags |
                    MERGE (a:Asset {tagNumber: tag})
                    ON CREATE SET a.id = randomUUID(), a.source = 'document'
                    MERGE (d)-[:REFERENCES]->(a))
                FOREACH (name IN $faults |
                    MERGE (f:FailureMode {name: name}) ON CREATE SET f.source="document"
                    MERGE (d)-[:REFERENCES]->(f))
                FOREACH (code IN $procedures |
                    MERGE (p:Procedure {id: code})
                    ON CREATE SET p.title = code,p.source="document"
                    MERGE (d)-[:REFERENCES]->(p))
                WITH d
                MATCH (d)-[:ASSERTS]->(e:Evidence)
                MATCH (d)-[:REFERENCES]->(a:Asset)
                WHERE size($tags)=1
                MERGE (e)-[:OBSERVED_IN {documentId:$id}]->(a)
                """, Map.of("version",doc.version(),"facts",facts,"id", doc.id(), "title", doc.title(), "tags", doc.tags(),
                    "faults", doc.faults(), "procedures", doc.procedures())).consume();
            prune(tx);
            });
        } catch (Exception ex) {
            throw new IllegalStateException("Graph write incomplete",ex);
        }
    }
}
