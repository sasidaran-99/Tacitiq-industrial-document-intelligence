package com.tacitiq.modules.document.service;

import com.tacitiq.modules.auth.dto.CustomUserDetails;
import com.tacitiq.modules.document.entity.Document;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.UUID;

public final class SourceAccess {
    private SourceAccess() {}
    private static CustomUserDetails actor(){
        var auth=SecurityContextHolder.getContext().getAuthentication();
        if(auth==null || !(auth.getPrincipal() instanceof CustomUserDetails user))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return user;
    }
    public static UUID owner(){return actor().getId();}
    public static boolean privileged(){
        return actor().getAuthorities().stream().anyMatch(a->a.getAuthority().matches("ROLE_(ADMIN|PLANT_MANAGER)"));
    }
    public static boolean visible(Document d){return privileged() || owner().equals(d.getUploadedBy());}
    public static void require(Document d){
        if(!visible(d))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}
