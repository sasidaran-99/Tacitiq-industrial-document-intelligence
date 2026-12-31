package com.tacitiq.modules.document.service;

import com.tacitiq.core.config.EventListenerService;
import com.tacitiq.modules.graph.service.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.context.annotation.Profile;
import java.util.UUID;

/** Connection-scoped transaction lock releases on process exit. No business transaction spans OCR. */
@Component
@Profile("!test")
public class WorkQueue {
    private final JdbcTemplate db;
    private final DocumentService docs;
    private final EventListenerService parser;
    private final DocumentGraphWriter graph;

    public WorkQueue(JdbcTemplate db, DocumentService docs, EventListenerService parser, DocumentGraphWriter graph){
        this.db=db; this.docs=docs; this.parser=parser; this.graph=graph;
    }

    @Scheduled(fixedDelay=400,initialDelay=1500,scheduler="evidenceWorkers")
    public void project(){poll(false);}
    @Scheduled(fixedDelay=400,initialDelay=1500,scheduler="evidenceWorkers")
    public void parse(){poll(true);}
    @Scheduled(fixedDelay=400,initialDelay=1700,scheduler="evidenceWorkers")
    public void secondParser(){poll(true);}
    private void poll(boolean parse){
        for(var row:db.queryForList("""
            select kind,target,generation from work_jobs where due<=now() and (kind='parse')=?
            order by due limit 12
            """,parse)){
            run((String)row.get("kind"),(UUID)row.get("target"),(Long)row.get("generation"));
        }
    }
    private void run(String kind,UUID id,long generation){
        try(var lock=db.getDataSource().getConnection()){
            lock.setAutoCommit(false);
            try(var st=lock.prepareStatement("select pg_try_advisory_xact_lock(hashtextextended(?,0))")){
                st.setString(1,kind+id);
                try(var rs=st.executeQuery()){rs.next();if(!rs.getBoolean(1))return;}
                var result=db.queryForList("""
                    update work_jobs set attempts=attempts+1,diagnostic='running'
                    where kind=? and target=? and generation=? and due<=now() returning attempts
                    """,Integer.class,kind,id,generation);
                if(result.isEmpty())return;
                try{
                    switch(kind){
                        case "parse" -> {
                            var doc=docs.forWorker(id);
                            if(!"DONE".equals(doc.getEmbeddingStatus()))parser.handleDocumentUpload(doc);
                            if("FAILED".equals(docs.internal(id).getEmbeddingStatus())){
                                db.update("""
                                    update work_jobs set due=case when attempts<2 then now()+interval '10 seconds' end,
                                    diagnostic=case when attempts<2 then 'retry scheduled' else 'review original and reindex' end
                                    where kind=? and target=? and generation=?
                                    """,kind,id,generation);
                                return;
                            }
                        }
                        case "alerts" -> graph.alerts(id);
                        case "graph" -> {
                            var status=db.queryForList("select embedding_status from documents where id=?",String.class,id);
                            if(status.contains("DONE")) graph.project(DocumentProjection.from(docs.internal(id)));
                            else graph.remove(id.toString());
                        }
                        default -> throw new IllegalArgumentException();
                    }
                    db.update("update work_jobs set due=null,diagnostic=null where kind=? and target=? and generation=?",kind,id,generation);
                }catch(Exception ex){
                    int attempt=result.get(0);
                    db.update("""
                        update work_jobs set diagnostic=?,due=case when attempts>=8 then null
                         else now()+make_interval(secs=>?) end where kind=? and target=? and generation=?
                        """,ex.getClass().getSimpleName(),1<<Math.min(7,attempt),kind,id,generation);
                    if(kind.equals("parse") && attempt>=8)docs.failed(id,"Retry limit reached");
                }
            }finally{lock.rollback();}
        }catch(java.sql.SQLException ex){throw new IllegalStateException("Worker connection failure",ex);}
    }
}
