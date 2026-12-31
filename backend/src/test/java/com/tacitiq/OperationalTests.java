package com.tacitiq;

import com.tacitiq.modules.asset.service.ConditionService;
import com.tacitiq.modules.asset.service.ConditionService.*;
import java.util.*;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OperationalTests {
    final Map<String,Limit> rules=Map.of("temperature",new Limit("C",65d,80d,false,"Motor"),
            "flow",new Limit("m3/h",100d,80d,true,null));
    Reading reading(double t,double f,int minutes){
        return new Reading(UUID.randomUUID(),OffsetDateTime.now().minusMinutes(minutes),"LAB","bench",
                Map.of("temperature",t,"flow",f),Map.of("temperature","C","flow","m3/h"));
    }
    State state(Reading... readings){return ConditionService.assess(List.of(readings),rules,List.of());}
    @Test void missingAndStale(){
        assertEquals("MISSING",state().status());
        assertEquals("STALE",state(reading(90,120,16)).status());
        assertNull(state(reading(90,120,16)).score());
    }
    @Test void limits(){
        assertEquals(1d,state(reading(60,120,0)).score());
        assertEquals("WARNING",state(reading(65,120,0)).status());
        assertEquals(0.2,state(reading(81,70,0)).score());
    }
    @Test void recoveryBandAndTrend(){
        var rule=Map.of("temperature",new Limit("C",65d,80d,false,"Motor",2d));
        List<Map<String,Object>> alert=List.of(Map.of("metric","temperature","severity","CRITICAL"));
        assertEquals("CRITICAL",ConditionService.assess(List.of(reading(79,120,0)),rule,alert).status());
        assertEquals("WARNING",ConditionService.assess(List.of(reading(77,120,0)),rule,alert).status());
        assertEquals("NORMAL",ConditionService.assess(List.of(reading(62,120,0)),rule,alert).status());
        assertTrue(state(reading(60,120,0),reading(55,120,1),reading(50,120,2)).reasons().stream().anyMatch(x->x.contains("three readings")));
    }
    @Test void sustained(){
        assertEquals("CRITICAL",state(reading(70,120,0),reading(66,130,1),reading(68,110,2)).status());
    }
}
