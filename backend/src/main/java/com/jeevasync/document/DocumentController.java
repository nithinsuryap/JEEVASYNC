
package com.jeevasync.document;

import com.jeevasync.document.entity.Document;
import com.jeevasync.document.service.DocumentService;
import com.jeevasync.security.CurrentUser;

import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/documents")
public class DocumentController {

    private final DocumentService service;

    public DocumentController(DocumentService service) {
        this.service = service;
    }

    // Upload a document
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> upload(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam("file") MultipartFile file) {

        Document document = service.upload(CurrentUser.id(jwt), file);

        return response(document);
    }

    // List logged-in user's documents
    @GetMapping
    public List<Map<String, Object>> list(
            @AuthenticationPrincipal Jwt jwt) {

        return service.list(CurrentUser.id(jwt))
                .stream()
                .map(this::response)
                .toList();
    }

    // Download a document
    @GetMapping("/{id}/download")
    public ResponseEntity<InputStreamResource> download(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id) {

        Long userId = CurrentUser.id(jwt);

        Document document = service.getOwned(userId, id);
        InputStream stream = service.download(userId, id);

        ContentDisposition disposition =
                ContentDisposition.attachment()
                        .filename(
                                document.getOriginalFilename(),
                                StandardCharsets.UTF_8)
                        .build();

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(
                        document.getContentType()))
                .contentLength(document.getFileSize())
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition.toString())
                .body(new InputStreamResource(stream));
    }

    // Delete a document
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id) {

        service.delete(CurrentUser.id(jwt), id);

        return ResponseEntity.noContent().build();
    }

    // Document response
    private Map<String, Object> response(Document document) {
        Map<String, Object> response = new HashMap<>();
        response.put("id", document.getId());
        response.put("filename", document.getOriginalFilename());
        response.put("originalFilename", document.getOriginalFilename());
        response.put("contentType", document.getContentType());
        response.put("fileSize", document.getFileSize());
        response.put("createdAt", document.getCreatedAt());
        return response;
    }
}
