package com.tacitiq.modules.search.controller;

import com.tacitiq.modules.ai.service.EmbeddingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.*;

@RestController
@RequestMapping("/api/search")
public class SearchController {
    private final EmbeddingService encoder;
    private final JdbcTemplate sql;
    public SearchController(EmbeddingService encoder, JdbcTemplate sql) {
        this.encoder=encoder;
        this.sql=sql;
    }

    @PostMapping
    public ResponseEntity<List<Map<String,Object>>> search(@RequestBody Map<String,String> body) {
        String q=body.get("query");
        if(q==null || q.isBlank() || q.length()>2000) return ResponseEntity.badRequest().build();
        return ResponseEntity.ok(rank(q,body.get("assetTag"),body.get("docType")));
    }

    public List<Map<String,Object>> conflicts(String tag){
        return sql.queryForList("""
            with scoped as (
                select d.id,d.version,f->>'field' as field, f->>'value' as value, f->>'page' as page
                from documents d cross join lateral jsonb_array_elements(
                    case when d.extracted_findings like '{%' then d.extracted_findings::jsonb->'facts' else '[]'::jsonb end
                ) f
                where d.embedding_status='DONE' and upper(d.extracted_tags)=upper(?)
                    and (? or d.uploaded_by=?) and (f->>'field') ~ '(temperature|pressure|speed|capacity|power|flow rate|serial|model)'
            )
            select field,string_agg(distinct value||' ['||id::text||' v'||version||' page '||page||']', ' / ') as records
            from scoped group by field having count(distinct lower(regexp_replace(value,'[[:space:]]','','g')))>1
            limit 10
            """,tag,com.tacitiq.modules.document.service.SourceAccess.privileged(),
                  com.tacitiq.modules.document.service.SourceAccess.owner());
    }
    public List<Map<String,Object>> rank(String query, String tag, String type) {
        String intent=tag==null?query:query.replaceAll("(?i)"+java.util.regex.Pattern.quote(tag)," ").strip();
        if(intent.isBlank())intent=query;
        float[] v=encoder.getEmbedding(intent);
        return sql.queryForList("""
            with scores as (
             select c.id,c.document_id as "documentId",d.title,d.version,c.chunk_index as "chunkIndex",
                    c.content,c.page_number as page,c.section_title as section,c.extraction,
                    ts_rank_cd(to_tsvector('simple',c.content),plainto_tsquery('simple',?)) lexical,
                    case when c.vector_model=? then 1 - (c.embedding <=> cast(? as vector)) end similarity
             from document_chunks c join documents d on d.id=c.document_id
             where d.embedding_status='DONE' and (? or d.uploaded_by=?) and (?='' or upper(d.doc_type)=upper(?) or upper(d.detected_type)=upper(?))
               and (?='' or upper(?)=any(string_to_array(upper(d.extracted_tags),', ')))
            )
            select *, coalesce(similarity,0)+least(lexical*4,1) score,
                   case when similarity is null then 'text' when lexical>0 then 'hybrid' else 'vector' end method
            from scores where lexical>0 or similarity>=0.32 order by score desc,id limit 8
            """,intent,EmbeddingService.VERSION,v==null?null:encoder.toVectorString(v),
                com.tacitiq.modules.document.service.SourceAccess.privileged(),
                com.tacitiq.modules.document.service.SourceAccess.owner(),Objects.toString(type,""),type,type,Objects.toString(tag,""),tag);
    }
}
