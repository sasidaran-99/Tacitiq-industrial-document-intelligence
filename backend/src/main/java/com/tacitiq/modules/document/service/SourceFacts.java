package com.tacitiq.modules.document.service;

import java.util.*;
import java.util.regex.Pattern;

/** Preserve occurrences. A table row is unassigned until a human resolves its columns. */
public final class SourceFacts {
    private SourceFacts(){}
    private static final Pattern LABEL=Pattern.compile(
        "(?i)^\\s*(manufacturer|model|serial(?: number)?|alarm code|fault code|component|symptom|procedure|capacity|flow rate|maintenance interval|(?:max(?:imum)?\\.? |min(?:imum)?\\.? )?(?:operating |inlet |outlet |ambient )?(?:temperature|speed|pressure)(?: limit)?|rated power)\\s*[:=]\\s*(.{1,180})$");
    private static final Pattern UNIT=Pattern.compile(
        "(?i)(?:^|\\s|[0-9|])(?:°\\s*[CF]|bar[g]?|psi[g]?|[mk]?pa|rpm|mm/s|m3/h|l/min|kw|v|hz)(?:$|\\s|[|])");
    public static List<Map<String,Object>> extract(List<DocumentParserService.Page> pages){
        List<Map<String,Object>> facts=new ArrayList<>();
        for(var page:pages){
            int line=0;
            for(String row:page.text().split("\\R")){
                line++;
                var match=LABEL.matcher(row);
                boolean labeled=match.matches();
                boolean table=!labeled && UNIT.matcher(row).find() && row.matches(".*[0-9].*");
                if(!labeled && !table) continue;
                String field=labeled?match.group(1).toLowerCase(Locale.ROOT):"measurement row";
                String value=labeled?match.group(2).strip():row.strip();
                boolean review=table || page.confidence()!=null || value.contains("|");
                facts.add(Map.of("field",field,"value",value.substring(0,Math.min(320,value.length())),
                        "page",page.number(),"line",line,"method",page.method(),"review",review));
                if(facts.size()>3000)throw new IllegalArgumentException("Too many extracted fields");
            }
        }
        return facts;
    }
}
