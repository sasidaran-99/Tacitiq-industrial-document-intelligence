package com.tacitiq.modules.document.service;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.ss.usermodel.*;
import org.apache.tika.Tika;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

@Service
public class DocumentParserService {

    private static final Logger log = LoggerFactory.getLogger(DocumentParserService.class);
    private final Tika tika = new Tika();

    public record Page(int number, String text, String method, Double confidence) {}
    public record Piece(Page page, String section, String content) {}

    public String extractText(File file) throws IOException {
        return pages(file).stream().map(Page::text).collect(java.util.stream.Collectors.joining("\n\n"));
    }

    public List<Page> pages(File file) throws IOException {
        String name = file.getName().toLowerCase(java.util.Locale.ROOT);
        List<Page> result = new ArrayList<>();
        if (name.endsWith(".pdf")) {
            try (PDDocument pdf=Loader.loadPDF(file)) {
                if (pdf.getNumberOfPages()>150) throw new IOException("Page limit exceeded");
                if(pdf.isEncrypted() || pdf.getDocumentCatalog().getOpenAction() instanceof org.apache.pdfbox.pdmodel.interactive.action.PDActionJavaScript)
                    throw new IOException("Active or encrypted PDF");
                var strip=new PDFTextStripper();
                strip.setSortByPosition(true);
                var render=new org.apache.pdfbox.rendering.PDFRenderer(pdf);
                for(int i=1;i<=pdf.getNumberOfPages();i++) {
                    strip.setStartPage(i);
                    strip.setEndPage(i);
                    String text=strip.getText(pdf);
                    if (!text.isBlank()) result.add(digital(i,text));
                    else {
                        var box=pdf.getPage(i-1).getCropBox();
                        if(box.getWidth()*box.getHeight()>2_000_000) throw new IOException("Page too large");
                        var image=java.nio.file.Files.createTempFile("scan-", ".png");
                        try {
                            javax.imageio.ImageIO.write(render.renderImageWithDPI(i-1,180),"png",image.toFile());
                            result.add(scan(i,image.toFile()));
                        } finally { java.nio.file.Files.deleteIfExists(image); }
                    }
                }
            }
        } else if (name.matches(".*\\.(png|jpg|jpeg|tiff?)")) result.add(scan(1,file));
        else if (name.endsWith(".docx")) result.add(digital(1,extractDocxText(file)));
        else if (name.matches(".*\\.xlsx?")) result.add(digital(1,extractExcelText(file)));
        else try(InputStream stream=new FileInputStream(file)) {
            result.add(digital(1,tika.parseToString(stream)));
        } catch(Exception ex) { throw new IOException("Cannot read text",ex); }
        if(result.isEmpty() || result.stream().mapToLong(p->p.text().length()).sum()>1_500_000)
            throw new IOException("Empty or oversized document");
        return result;
    }

    private Page digital(int n,String text) throws IOException {
        if(text==null || text.isBlank()) throw new IOException("No text");
        return new Page(n,normalize(text),"digital",null);
    }
    private String normalize(String text) {
        return java.text.Normalizer.normalize(text,java.text.Normalizer.Form.NFKC)
                .replace("\r\n","\n").replace('\r','\n').replace("\u0000","").strip();
    }
    private Page scan(int n,File image) throws IOException {
        try(var stream=javax.imageio.ImageIO.createImageInputStream(image)) {
            var readers=javax.imageio.ImageIO.getImageReaders(stream);
            if(!readers.hasNext()) throw new IOException("Invalid image");
            var reader=readers.next();
            try {
                reader.setInput(stream);
                if((long)reader.getWidth(0)*reader.getHeight(0)>20_000_000) throw new IOException("Image too large");
            } finally { reader.dispose(); }
        }
        var result=com.tacitiq.modules.ai.service.LocalModel.run("ocr",image.getAbsolutePath());
        String text=normalize(result.path("text").asText())
                .replaceAll("(?i)\\b(pump|motor|valve|equipment|asset|compressor)(?=[PKEVM]-\\d{3,}\\b)", "$1 ");
        if(text.isBlank()) throw new IOException("Empty OCR result");
        return new Page(n,text,"ocr",result.path("confidence").asDouble());
    }
    public List<Piece> pieces(List<Page> pages) {
        List<Piece> result=new ArrayList<>();
        for(Page page:pages) {
            String heading=page.text().lines().findFirst().orElse("");
            StringBuilder section=new StringBuilder();
            for(String line:page.text().lines().toList()){
                if(line.matches("(?i)^\\s*(?:\\d+(?:\\.\\d+)*\\.?\\s+[a-z][^:]{2,60}|technical data|specifications|maintenance|inspection|troubleshooting|procedures?)\\s*$")){
                    if(!section.isEmpty()){
                        for(String chunk:chunkText(section.toString().strip(),130,20))
                            result.add(new Piece(page,heading.substring(0,Math.min(120,heading.length())),chunk));
                        section.setLength(0);
                    }
                    heading=line.strip();
                }
                section.append(line).append('\n');
            }
            if(!section.isEmpty())for(String chunk:chunkText(section.toString().strip(),130,20))
                result.add(new Piece(page,heading.substring(0,Math.min(120,heading.length())),chunk));
            if(result.size()>1200)throw new IllegalArgumentException("Chunk limit exceeded");
        }
        return result;
    }

    private String extractDocxText(File file) throws IOException {
        try (FileInputStream fis = new FileInputStream(file);
             XWPFDocument document = new XWPFDocument(fis);
             XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
            return extractor.getText();
        }
    }

    private String extractExcelText(File file) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (FileInputStream fis = new FileInputStream(file);
             Workbook workbook = WorkbookFactory.create(fis)) {
            for (int i = 0; i < workbook.getNumberOfSheets(); i++) {
                Sheet sheet = workbook.getSheetAt(i);
                sb.append("Sheet: ").append(sheet.getSheetName()).append("\n");
                for (Row row : sheet) {
                    for (Cell cell : row) {
                        switch (cell.getCellType()) {
                            case STRING -> sb.append(cell.getStringCellValue()).append("\t");
                            case NUMERIC -> {
                                if (DateUtil.isCellDateFormatted(cell)) {
                                    sb.append(cell.getDateCellValue()).append("\t");
                                } else {
                                    sb.append(cell.getNumericCellValue()).append("\t");
                                }
                            }
                            case BOOLEAN -> sb.append(cell.getBooleanCellValue()).append("\t");
                            case FORMULA -> sb.append(cell.getCellFormula()).append("\t");
                            default -> sb.append("").append("\t");
                        }
                    }
                    sb.append("\n");
                }
            }
        }
        return sb.toString();
    }

    public List<String> chunkText(String text, int chunkSize, int overlap) {
        List<String> chunks = new ArrayList<>();
        if (text == null || text.isBlank()) {
            return chunks;
        }

        String[] words = text.split("\\s+");
        int step = chunkSize - overlap;
        if (step <= 0) {
            step = chunkSize / 2;
        }

        for (int i = 0; i < words.length; i += step) {
            StringBuilder sb = new StringBuilder();
            int end = Math.min(i + chunkSize, words.length);
            for (int j = i; j < end; j++) {
                sb.append(words[j]).append(" ");
            }
            chunks.add(sb.toString().trim());
            if (end == words.length) {
                break;
            }
        }
        return chunks;
    }
}
