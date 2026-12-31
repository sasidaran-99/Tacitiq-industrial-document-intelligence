package com.tacitiq.modules.asset.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.context.ApplicationEventPublisher;
import java.util.*;
import java.time.*;

@Service
public class ConditionService {
    public enum Origin { SENSOR, LAB, SIMULATED }
    public record Sample(OffsetDateTime timestamp, Origin source, String sourceId,
                         Map<String,Double> values, Map<String,String> units) {}
    public record Limit(String unit,Double warning,Double critical,boolean lower,String component,Double hysteresis) {
        public Limit(String u,Double w,Double c,boolean lower,String part){ this(u,w,c,lower,part,0d); }
        double margin(){return hysteresis==null?0:hysteresis;}
    }
    public record Reading(UUID id,OffsetDateTime timestamp,String source,String sourceId,
                          Map<String,Double> values,Map<String,String> units) {}
    public record State(String status, Double score, Reading latest,List<String> reasons,
                        Map<String,Limit> thresholds,List<Map<String,Object>> alerts) {}
    public record Change(UUID asset, String status, UUID sample, String origin) {}
    private final JdbcTemplate db;
    private final ObjectMapper mapper;
    private final ApplicationEventPublisher events;
    public static final Map<String,String> UNITS=Map.of("temperature","C","vibration","mm/s",
            "pressure","bar","flow","m3/h","rpm","rpm","voltage","V","current","A","power","kW");

    public ConditionService(JdbcTemplate db,ObjectMapper mapper,ApplicationEventPublisher events) {
        this.db=db; this.mapper=mapper; this.events=events;
    }

    private String json(Object value) {
        try {return mapper.writeValueAsString(value);}
        catch(Exception ex){throw new IllegalArgumentException("Invalid JSON");}
    }
    private <T> T parse(String text,TypeReference<T> type) {
        try{return mapper.readValue(text,type);}
        catch(Exception ex){throw new IllegalStateException("Invalid stored telemetry");}
    }
    private void check(boolean ok,String msg) {
        if(!ok) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,msg);
    }
    private void asset(UUID id,boolean lock) {
        if(db.queryForList("select id from assets where id=?"+(lock?" for update":""),id).isEmpty())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Unknown asset");
    }
    public Map<String,Limit> limits(UUID id) {
        var rows=db.queryForList("select rules::text from operating_limits where asset_id=?",String.class,id);
        return rows.isEmpty()? Map.of():parse(rows.get(0),new TypeReference<>(){});
    }
    @Transactional
    public State configure(UUID id,Map<String,Limit> rules) {
        asset(id,true);
        check(!rules.isEmpty() && rules.size()<=UNITS.size(),"Missing limits");
        rules.forEach((name,r)->check(r!=null && UNITS.containsKey(name) && UNITS.get(name).equals(r.unit())
                && r.warning()!=null && r.critical()!=null && Double.isFinite(r.warning()) && Double.isFinite(r.critical())
                && (r.lower()? r.warning()>r.critical():r.warning()<r.critical())
                && r.margin()>=0 && r.margin()<Math.abs(r.warning()-r.critical())
                && (r.component()==null || r.component().length()<=64),"Invalid thresholds or unit"));
        if(!rules.equals(limits(id))){
            db.update("update condition_alerts set resolved_at=now() where asset_id=? and resolved_at is null",id);
            audit(id,"thresholds",org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName(),json(rules));
        }
        db.update("insert into operating_limits values (?,?::jsonb) on conflict(asset_id) do update set rules=excluded.rules",id,json(rules));
        return state(id,null);
    }

    private void audit(UUID id,String action,String actor,String note){
        db.update("insert into operational_audit(actor,action,target,note) values(?,?,?,?)",actor,action,id,note);
    }

    @Transactional
    public void bind(UUID id,String source,String principal,String actor){
        asset(id,true);
        check(source.matches("[A-Za-z0-9._:-]{1,80}") && principal!=null && principal.length()<=254 && !principal.isBlank(),"Invalid gateway binding");
        db.update("insert into sensor_owners values(?,?,?) on conflict(asset_id,source_id) do update set actor=excluded.actor",id,source,principal);
        audit(id,"gateway binding",actor,source);
    }

    public List<Reading> history(UUID id,int count,Origin origin) {
        check(count>=1 && count<=10000,"Invalid point count");
        String filter=origin==null?"":origin.name();
        return db.query("""
            select id,at_time,origin,source_id,readings,units from operational_samples
            where asset_id=? and (?='' or origin=?) order by at_time desc,id desc limit ?
            """,(rs,i)->new Reading(rs.getObject(1,UUID.class),rs.getObject(2,OffsetDateTime.class),
                rs.getString(3),rs.getString(4),parse(rs.getString(5),new TypeReference<>(){}),
                parse(rs.getString(6),new TypeReference<>(){})),id,filter,filter,count);
    }

    @Transactional
    public Map<String,Object> ingest(UUID id,List<Sample> samples,String actor,boolean allowSensor) {
        asset(id,true);
        check(!samples.isEmpty() && samples.size()<=256,"Batch must contain 1–256 samples");
        int accepted=0;
        var sorted=new ArrayList<>(samples);
        for(var s:sorted) {
            check(s!=null && s.source()!=null && s.timestamp()!=null && !s.timestamp().isAfter(OffsetDateTime.now().plusSeconds(30))
                && s.sourceId()!=null && s.sourceId().matches("[A-Za-z0-9._:-]{1,80}") && s.values()!=null
                && !s.values().isEmpty() && s.units()!=null && s.values().keySet().equals(s.units().keySet()),"Invalid timestamp, origin or readings");
            if(s.source()==Origin.SENSOR && (!allowSensor || db.queryForList(
                    "select 1 from sensor_owners where asset_id=? and source_id=? and actor=?",id,s.sourceId(),actor).isEmpty())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
            s.values().forEach((name,value)->check(UNITS.containsKey(name) && UNITS.get(name).equals(s.units().get(name))
                && value!=null && Double.isFinite(value) && Math.abs(value)<=1e9 && (!Set.of("rpm","vibration").contains(name)||value>=0),
                "Unsupported measurement, unit or value"));
        }
        sorted.sort(Comparator.comparing(Sample::timestamp));
        var rules=limits(id);
        for(var s:sorted) {
            var inserted=db.queryForList("""
                insert into operational_samples(asset_id,at_time,origin,source_id,readings,units,recorded_by)
                values (?,?,?,?,?::jsonb,?::jsonb,?) on conflict do nothing returning id
                """,UUID.class,id,s.timestamp(),s.source().name(),s.sourceId(),json(s.values()),json(s.units()),actor);
            if(inserted.isEmpty()) {
                if(!Boolean.TRUE.equals(db.queryForObject("""
                    select readings=?::jsonb and units=?::jsonb from operational_samples
                    where asset_id=? and at_time=? and origin=? and source_id=?
                    """,Boolean.class,json(s.values()),json(s.units()),id,s.timestamp(),s.source().name(),s.sourceId())))
                    throw new ResponseStatusException(HttpStatus.CONFLICT,"Different readings for this sample");
                continue;
            }
            accepted++;
            if(s.timestamp().isBefore(OffsetDateTime.now().minusMinutes(15)))continue;
            var rows=history(id,3,s.source());
            if(!rows.get(0).id().equals(inserted.get(0)) || stale(rows.get(0))) continue;
            var open=openAlerts(id,s.source());
            for(var metric:rules.keySet()) {
                if(!s.values().containsKey(metric)) continue;
                var rule=rules.get(metric);
                int level=withMargin(rows,metric,rule,open);
                var args=new Object[]{id,s.source().name(),metric};
                if(level==0) {
                    db.update("update condition_alerts set resolved_at=? where asset_id=? and origin=? and metric=? and resolved_at is null",
                            s.timestamp(),args[0],args[1],args[2]);
                } else {
                    var severity=level==2?"CRITICAL":"WARNING";
                    db.update("""
                        insert into condition_alerts(asset_id,sample_id,metric,origin,severity,observed_at,description)
                        values (?,?,?,?,?,?,?) on conflict(asset_id,origin,metric) where resolved_at is null
                        do update set acknowledged_by=case when excluded.severity='CRITICAL' and condition_alerts.severity='WARNING' then null else condition_alerts.acknowledged_by end,
                            severity=excluded.severity,description=excluded.description,sample_id=excluded.sample_id,
                            observed_at=excluded.observed_at
                        """,id,inserted.get(0),metric,s.source().name(),severity,s.timestamp(),reason(rows,metric,rule)+(level>severity(rows,metric,rule)?" · hysteresis hold":""));
                }
            }
            var evaluated=assess(rows,rules,openAlerts(id,s.source()));
            db.update("update operational_samples set evaluation=?::jsonb where id=?",json(evaluated),inserted.get(0));
            events.publishEvent(new Change(id,evaluated.status(),inserted.get(0),s.source().name()));
        }
        audit(id,"ingest",actor,"accepted="+accepted+", duplicates="+(samples.size()-accepted));
        return Map.of("accepted",accepted,"duplicates",samples.size()-accepted,"condition",state(id,null));
    }

    private static boolean stale(Reading r) {return r.timestamp().isBefore(OffsetDateTime.now().minusMinutes(15));}
    private static int level(Double value,Limit rule) {
        if(value==null)return -1;
        double sign=rule.lower()?-1:1;
        return sign*value>=sign*rule.critical()?2:sign*value>=sign*rule.warning()?1:0;
    }
    private static int severity(List<Reading> rows,String metric,Limit rule) {
        int current=level(rows.get(0).values().get(metric),rule);
        if(current==1 && rows.size()>=3 && rows.stream().limit(3).allMatch(r->!stale(r)
                && r.sourceId().equals(rows.get(0).sourceId()) && level(r.values().get(metric),rule)>0)) return 2;
        return current;
    }
    private static int withMargin(List<Reading> rows,String key,Limit rule,List<Map<String,Object>> alerts){
        int next=severity(rows,key,rule);
        if(next<0 || rule.margin()==0)return next;
        for(var alert:alerts)if(key.equals(alert.get("metric"))){
            double sign=rule.lower()?-1:1;
            double value=sign*rows.get(0).values().get(key);
            if("CRITICAL".equals(alert.get("severity")) && value>=sign*rule.critical()-rule.margin())return 2;
            if(value>=sign*rule.warning()-rule.margin())return Math.max(1,next);
        }
        return next;
    }

    private static String reason(List<Reading> rows,String name,Limit rule) {
        double v=rows.get(0).values().get(name);
        return name+" "+v+" "+rule.unit()+" · "+(level(v,rule)==2?"critical "+rule.critical():
                (severity(rows,name,rule)==2?"sustained ":"")+"warning "+rule.warning());
    }
    public static State assess(List<Reading> rows,Map<String,Limit> rules,List<Map<String,Object>> alerts) {
        if(rows.isEmpty())return new State("MISSING",null,null,List.of(),rules,alerts);
        Reading r=rows.get(0);
        if(stale(r))return new State("STALE",null,r,List.of(),rules,alerts);
        if(rules.isEmpty())return new State("UNCONFIGURED",null,r,List.of(),rules,alerts);
        List<String> reasons=new ArrayList<>();
        int worst=0,penalty=0,missing=0;
        for(var metric:rules.keySet()){
            var rule=rules.get(metric);
            int severity=withMargin(rows,metric,rule,alerts);
            if(severity<0){missing++;reasons.add(metric+" missing");continue;}
            if(severity>0)reasons.add(reason(rows,metric,rule)
                    +(severity>severity(rows,metric,rule)?" · hysteresis hold":"")
                    +" · minus "+(severity==2?40:15)+" points");
            if(rows.size()>=3 && rows.stream().limit(3).allMatch(x->x.values().containsKey(metric)
                    && !stale(x) && r.sourceId().equals(x.sourceId()))){
                var prev=rows.get(1).values().get(metric);
                double sign=rule.lower()?-1:1;
                if(sign*r.values().get(metric)>sign*prev && sign*prev>sign*rows.get(2).values().get(metric))
                    reasons.add(metric+" moving toward adverse range over three readings");
            }
            penalty+=severity==2?40:severity==1?15:0;
            worst=Math.max(severity,worst);
        }
        return new State(worst==2?"CRITICAL":worst==1?"WARNING":missing>0?"INCOMPLETE":"NORMAL",
                missing>0?null:Math.max(0,100-penalty)/100d,r,reasons,rules,alerts);
    }

    public State state(UUID id,Origin source) {
        asset(id,false);
        // A newer demonstration must never mask a stale physical feed.
        if(source==null) {
            var origins=db.queryForList("""
                select distinct origin from operational_samples where asset_id=?
                """,String.class,id);
            for(var candidate:Origin.values())if(origins.contains(candidate.name())){ source=candidate;break; }
        }
        var first=history(id,3,source);
        if(first.isEmpty())return assess(first,limits(id),List.of());
        Origin selected=Origin.valueOf(first.get(0).source());
        return assess(first,limits(id),openAlerts(id,selected));
    }

    public List<Map<String,Object>> playback(UUID id, Origin source){
        asset(id,false);
        return db.query("""
            select evaluation::text from operational_samples where asset_id=? and origin=? and evaluation is not null
            order by at_time desc limit 72
            """,(rs,i)->parse(rs.getString(1),new TypeReference<Map<String,Object>>(){}),id,source.name());
    }

    private List<Map<String,Object>> openAlerts(UUID id, Origin selected){
        return db.queryForList("""
            select id,metric,severity,description,sample_id,observed_at,acknowledged_by from condition_alerts
            where asset_id=? and origin=? and resolved_at is null
            """,id,selected.name());
    }
    @Transactional
    public void acknowledge(UUID id,UUID alert,String actor){
        if(db.update("update condition_alerts set acknowledged_by=? where id=? and asset_id=? and resolved_at is null",
                actor,alert,id)==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        audit(id,"acknowledge",actor,alert.toString());
    }
}
