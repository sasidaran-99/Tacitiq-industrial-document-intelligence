package com.tacitiq.modules.document.service;

import com.tacitiq.modules.document.dto.DocumentDto;
import com.tacitiq.modules.ai.entity.DocumentChunk;
import com.tacitiq.modules.ai.repository.DocumentChunkRepository;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import com.tacitiq.modules.document.entity.Document;
import com.tacitiq.modules.document.repository.DocumentRepository;
import org.apache.tika.Tika;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class DocumentService {

    private static final Logger log = LoggerFactory.getLogger(DocumentService.class);
    private final DocumentRepository documentRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final Tika tika = new Tika();
    private final Path uploadPath;
    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.jdbc.core.JdbcTemplate sql;
    @org.springframework.beans.factory.annotation.Autowired
    private com.tacitiq.modules.ai.service.EmbeddingService encoder;

    public DocumentService(
            DocumentRepository documentRepository,
            ApplicationEventPublisher eventPublisher,
            @Value("${tacitiq.ai.upload-dir}") String uploadDir) {
        this.documentRepository = documentRepository;

        this.eventPublisher = eventPublisher;
        this.uploadPath = Paths.get(uploadDir);
        try {
            Files.createDirectories(uploadPath);
        } catch (IOException e) {
            log.error("Failed to create upload directories", e);
        }
    }

    public List<DocumentDto> getAllDocuments() {
        return documentRepository.visible().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public DocumentDto getDocumentById(UUID id) {
        Document doc = internal(id);
        SourceAccess.require(doc);
        return mapToDto(doc);
    }

    public DocumentDto uploadDocument(MultipartFile file, String docType, UUID userId,UUID replaces) throws IOException {
        if(!SourceAccess.owner().equals(userId)) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN);
        String originalFilename = file.getOriginalFilename();
        if (file.isEmpty() || docType == null || docType.isBlank() || docType.length() > 50 || originalFilename == null || originalFilename.isBlank()) {
            throw new IllegalArgumentException("Filename cannot be empty");
        }

        // MIME validation via Tika (prevent script uploads masquerading as PDFs)
        String mimeType;
        try (var input = file.getInputStream()) {
            mimeType = tika.detect(input);
            log.debug("Validated upload type {}",mimeType);
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to analyze file integrity", e);
        }

        int dot = originalFilename.lastIndexOf('.');
        String extension = dot < 0 ? "" : originalFilename.substring(dot).toLowerCase(java.util.Locale.ROOT);
        boolean supported = switch (mimeType) {
            case "application/pdf" -> extension.equals(".pdf");
            case "application/vnd.openxmlformats-officedocument.wordprocessingml.document" -> extension.equals(".docx");
            case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" -> extension.equals(".xlsx");
            case "application/vnd.ms-excel" -> extension.equals(".xls");
            case "image/png" -> extension.equals(".png");
            case "image/jpeg" -> extension.equals(".jpg") || extension.equals(".jpeg");
            case "image/tiff" -> extension.equals(".tiff") || extension.equals(".tif");
            case "text/plain" -> extension.equals(".txt");
            default -> false;
        };
        if (!supported) throw new IllegalArgumentException("Unsupported file type or mismatched extension");
        if(extension.equals(".xlsx") || extension.equals(".docx")){
            try(var zip=new java.util.zip.ZipInputStream(file.getInputStream())){
                long expanded=0;
                int count=0;
                byte[] block=new byte[8192];
                for(var item=zip.getNextEntry();item!=null;item=zip.getNextEntry()){
                    String name=item.getName().toLowerCase(java.util.Locale.ROOT);
                    if(++count>2000 || name.contains("vbaproject") || name.contains("embeddings/") || name.contains("../"))
                        throw new IllegalArgumentException("Unsafe office archive");
                    for(int n;(n=zip.read(block))!=-1;)if((expanded+=n)>64000000)
                        throw new IllegalArgumentException("Archive expansion limit exceeded");
                }
            }
        }
        if(originalFilename.length()>240 || originalFilename.matches(".*[\\\\/\\p{Cntrl}].*"))
            throw new IllegalArgumentException("Invalid name");
        String digest;
        try(var stream=file.getInputStream()) { digest=hash(stream); }
        sql.queryForList("select pg_advisory_xact_lock(hashtext(?))",digest);
        var previous=sql.queryForList("select id from documents where content_hash=? and uploaded_by=?",UUID.class,digest,userId);
        if(replaces!=null && !SourceAccess.privileged())
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN);
        if(!previous.isEmpty()){
            if(replaces!=null && !replaces.equals(previous.get(0)))
                throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT);
            return getDocumentById(previous.get(0));
        }
        Path targetPath = uploadPath.resolve(UUID.randomUUID() + extension);
        try (var input = file.getInputStream()) {
            Files.copy(input, targetPath);
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) {
                    try { Files.deleteIfExists(targetPath); }
                    catch (IOException e) { log.warn("Rolled back upload cleanup failed", e); }
                }
            }
        });

        if(replaces!=null){
            var prior=snapshot(replaces);
            if(!userId.equals(prior.getUploadedBy()))throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN);
            prior.setStoragePath(targetPath.toAbsolutePath().toString());
            prior.setTitle(originalFilename);
            prior.setDocType(docType);
            prior.setVersion(prior.getVersion()+1);
            prior.setEmbeddingStatus("PENDING");
            prior.getRelatedAssets().clear();
            prior.setChunkCount(0);
            prior.setExtractedFindings(null);
            prior.setExtractedTags(null);
            prior.setExtractedProcedures(null);
            prior.setExtractedFailureModes(null);
            prior.setExtractedWorkOrders(null);
            prior.setExtractedSafetyReferences(null);
            prior.setProcessedAt(null);
            documentRepository.saveAndFlush(prior);
            sql.update("delete from document_chunks where document_id=?",replaces);
            sql.update("update documents set content_hash=?,progress=5,detected_type=null,failure_reason=null where id=?",digest,replaces);
            audit("replace",replaces);
            return mapToDto(prior);
        }
        Document doc = Document.builder()
                .docType(docType)
                .title(originalFilename)
                .storagePath(targetPath.toAbsolutePath().toString())
                .relatedAssets(new ArrayList<>())
                .version(1)
                .embeddingStatus("PENDING")
                .chunkCount(0)
                .uploadedBy(userId)
                .build();

        Document saved = documentRepository.saveAndFlush(doc);
        sql.update("update documents set content_hash=?,progress=5 where id=?",digest,saved.getId());
        DocumentDto dto = mapToDto(saved);

        audit("upload",saved.getId());

        return dto;
    }

    @Transactional
    public void updateStatus(UUID id, String status, int chunkCount) {
        Document doc = documentRepository.findById(id).orElse(null);
        if (doc != null) {
            doc.setEmbeddingStatus(status);
            doc.setChunkCount(chunkCount);
            doc.setProcessedAt(OffsetDateTime.now());
            documentRepository.save(doc);
        }
    }

    @Transactional
    public void updateStatusAndMetadata(UUID id, String status, List<DocumentParserService.Piece> contents, List<float[]> vectors,
                                        String tags, String failures, String procedures,
                                        String safety, String workOrders, String findings, List<UUID> relatedAssets) {
        Document doc = documentRepository.findById(id)
                .orElseThrow(() -> new IllegalStateException("Document missing during processing: " + id));
        doc.setEmbeddingStatus(status);
        sql.update("delete from document_chunks where document_id=?",id);
        sql.update("update documents set progress=100,failure_reason=null,detected_type=cast(? as jsonb)->>'detectedType' where id=?",findings,id);
        for (int i = 0; i < contents.size(); i++) {
            var c=contents.get(i);
            sql.update("""
                    insert into document_chunks(document_id,chunk_index,content,page_number,section_title,extraction,confidence,embedding,vector_model)
                    values(?,?,?,?,?,?,?,cast(? as vector),?)
                    """,id,i,c.content(),c.page().number(),c.section(),c.page().method(),c.page().confidence(),
                    vectors.isEmpty()?null:encoder.toVectorString(vectors.get(i)),vectors.isEmpty()?null:encoder.VERSION);

        }
        doc.setChunkCount(contents.size());
        doc.setProcessedAt(OffsetDateTime.now());
        doc.setExtractedTags(tags);
        doc.setExtractedFailureModes(failures);
        doc.setExtractedProcedures(procedures);
        doc.setExtractedSafetyReferences(safety);
        doc.setExtractedWorkOrders(workOrders);
        doc.setExtractedFindings(findings);
        if (relatedAssets != null) {
            doc.setRelatedAssets(relatedAssets);
        }
        documentRepository.save(doc);

    }

    private String hash(java.io.InputStream stream) throws IOException {
        try {
            var digest=java.security.MessageDigest.getInstance("SHA-256");
            new java.security.DigestInputStream(stream,digest).transferTo(java.io.OutputStream.nullOutputStream());
            return java.util.HexFormat.of().formatHex(digest.digest());
        } catch(java.security.NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
    }
    public void check(UUID id,File f) throws IOException {
        var path=f.toPath().toRealPath();
        if(!path.startsWith(uploadPath.toRealPath())) throw new IOException("Outside upload directory");
        var expected=sql.queryForObject("select content_hash from documents where id=?",String.class,id);
        try(var in=Files.newInputStream(path)){
            if(expected!=null && !hash(in).equals(expected)) throw new IOException("Changed file");
        }
    }
    @Transactional(propagation=org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    public List<float[]> embed(List<DocumentParserService.Piece> pieces) {
        return encoder.batch(pieces.stream().map(DocumentParserService.Piece::content).toList());
    }
    public void progress(UUID id,int value) { sql.update("update documents set progress=? where id=?",value,id); }
    public void failed(UUID id,String reason) {
        updateStatus(id,"FAILED",0);
        sql.update("update documents set failure_reason=? where id=?",reason,id);
    }
    public java.util.Map<String,Object> processing(UUID id) {
        getDocumentById(id);
        return sql.queryForMap("""
          select d.progress,d.failure_reason,d.detected_type,d.content_hash,d.embedding_status,d.version,
             p.attempts,p.diagnostic,g.diagnostic graph_error,g.due is not null graph_pending
          from documents d left join work_jobs p on p.kind='parse' and p.target=d.id
          left join work_jobs g on g.kind='graph' and g.target=d.id where d.id=?
          """,id);
    }
    public Document internal(UUID id){
        return documentRepository.findById(id).orElseThrow(()->new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND));
    }
    public DocumentDto forWorker(UUID id){return mapToDto(internal(id));}
    private void audit(String action,UUID id){
        sql.update("insert into operational_audit(actor,action,target) values(?,?,?)",SourceAccess.owner().toString(),action,id);
    }
    private Document snapshot(UUID id){
        if(sql.queryForList("select id from documents where id=? for update",id).isEmpty())
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND);
        var d=internal(id);
        SourceAccess.require(d);
        if(!java.util.Set.of("DONE","FAILED").contains(d.getEmbeddingStatus()))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Processing in progress");
        sql.update("""
            insert into source_revisions(id,version,snapshot)
            select id,version,to_jsonb(d)-'storage_path' from documents d where id=?
            on conflict do nothing
            """,id);
        return d;
    }
    public void reindex(UUID id){
        snapshot(id);
        sql.update("update documents set version=version+1,progress=5,failure_reason=null,embedding_status='PENDING' where id=?",id);
        audit("reindex",id);
    }
    public void remove(UUID id){
        snapshot(id);
        sql.update("delete from documents where id=?",id);
        audit("archive",id);
    }
    public List<java.util.Map<String,Object>> revisions(UUID id){
        return sql.queryForList("select version,recorded_at,snapshot->>'content_hash' as hash,snapshot->>'embedding_status' as status from source_revisions where id=? order by version desc",id);
    }
    public int reconcile(){
        audit("reconcile",null);
        return sql.update("""
            insert into work_jobs(kind,target)
            select 'graph',id from documents union select 'alerts',asset_id from condition_alerts
            union select 'graph',id from source_revisions
            on conflict(kind,target) do update set generation=work_jobs.generation+1,due=now(),attempts=0,diagnostic=null
            """);
    }
    private DocumentDto mapToDto(Document entity) {
        return new DocumentDto(
                entity.getId(),
                entity.getDocType(),
                entity.getTitle(),
                entity.getStoragePath(),
                entity.getRelatedAssets(),
                entity.getVersion(),
                entity.getEmbeddingStatus(),
                entity.getChunkCount(),
                entity.getUploadedBy(),
                entity.getProcessedAt(),
                entity.getExtractedTags(),
                entity.getExtractedFailureModes(),
                entity.getExtractedProcedures(),
                entity.getExtractedSafetyReferences(),
                entity.getExtractedWorkOrders(),
                entity.getExtractedFindings()
        );
    }
}
