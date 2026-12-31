package com.tacitiq.modules.document.controller;

import com.tacitiq.modules.auth.dto.CustomUserDetails;
import com.tacitiq.modules.document.dto.DocumentDto;
import com.tacitiq.modules.document.service.DocumentService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @GetMapping
    public ResponseEntity<List<DocumentDto>> getAllDocuments() {
        return ResponseEntity.ok(documentService.getAllDocuments());
    }

    @GetMapping("/{id}")
    public ResponseEntity<DocumentDto> getDocumentById(@PathVariable UUID id) {
        return ResponseEntity.ok(documentService.getDocumentById(id));
    }

    @GetMapping("/{id}/processing")
    public java.util.Map<String,Object> processing(@PathVariable UUID id) {
        return documentService.processing(id);
    }
    @GetMapping("/{id}/revisions")
    @PreAuthorize("hasAnyRole('ADMIN','PLANT_MANAGER')")
    public Object revisions(@PathVariable UUID id){return documentService.revisions(id);}
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> remove(@PathVariable UUID id){documentService.remove(id);return ResponseEntity.noContent().build();}
    @PostMapping("/reconcile")
    @PreAuthorize("hasRole('ADMIN')")
    public int reconcile(){return documentService.reconcile();}
    @PostMapping("/{id}/reindex")
    @PreAuthorize("hasAnyRole('ADMIN','PLANT_MANAGER')")
    public ResponseEntity<Void> reindex(@PathVariable UUID id) {
        documentService.reindex(id);
        return ResponseEntity.accepted().build();
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'PLANT_MANAGER', 'MAINTENANCE_ENGINEER', 'RELIABILITY_ENGINEER', 'HSE_OFFICER')")
    public ResponseEntity<DocumentDto> uploadDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam("docType") String docType,
            @RequestParam(required=false) UUID replaces,
            @AuthenticationPrincipal CustomUserDetails userDetails) throws IOException {
        
        UUID userId = userDetails != null ? userDetails.getId() : null;
        try {
            return ResponseEntity.ok(documentService.uploadDocument(file, docType, userId,replaces));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().build();
        }
    }
}
