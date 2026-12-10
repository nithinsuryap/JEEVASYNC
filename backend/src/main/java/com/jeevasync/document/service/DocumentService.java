
package com.jeevasync.document.service;

import com.jeevasync.document.entity.Document;
import com.jeevasync.document.repository.DocumentRepository;
import com.jeevasync.document.storage.DocumentStorageService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.UUID;

@Service
public class DocumentService {

    private static final long MAX_SIZE = 10L * 1024 * 1024;

    private final DocumentRepository repository;
    private final DocumentStorageService storage;

    public DocumentService(
            DocumentRepository repository,
            DocumentStorageService storage) {
        this.repository = repository;
        this.storage = storage;
    }

    @Transactional
    public Document upload(Long userId, MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Please select a file.");
        }

        if (file.getSize() > MAX_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Maximum file size is 10 MB.");
        }

        String filename = file.getOriginalFilename();

        if (filename == null || filename.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid filename.");
        }

        filename = filename.replace("\\", "/");
        filename = filename.substring(filename.lastIndexOf('/') + 1);

        if (filename.isBlank() || filename.length() > 255) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid filename.");
        }

        byte[] bytes;

        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Unable to read uploaded file.");
        }

        String contentType = detectType(bytes);

        if (contentType == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only valid PDF, JPG, JPEG and PNG files are allowed.");
        }

        String extension = filename.contains(".")
                ? filename.substring(filename.lastIndexOf('.') + 1).toLowerCase()
                : "";

        boolean validExtension = switch (contentType) {
            case "application/pdf" -> extension.equals("pdf");
            case "image/jpeg" -> extension.equals("jpg")
                    || extension.equals("jpeg");
            case "image/png" -> extension.equals("png");
            default -> false;
        };

        if (!validExtension) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "File extension does not match file content.");
        }

        String storageKey = UUID.randomUUID().toString();

        try {
            storage.store(
                    storageKey,
                    new ByteArrayInputStream(bytes),
                    bytes.length);

        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to store document.");
        }

        Document document = new Document();
        document.setUserId(userId);
        document.setOriginalFilename(filename);
        document.setStorageKey(storageKey);
        document.setContentType(contentType);
        document.setFileSize((long) bytes.length);

        try {
            return repository.save(document);
        } catch (RuntimeException e) {
            try {
                storage.delete(storageKey);
            } catch (IOException cleanupError) {
                e.addSuppressed(cleanupError);
            }
            throw e;
        }
    }

    @Transactional(readOnly = true)
    public List<Document> list(Long userId) {
        return repository.findAllByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public Document getOwned(Long userId, Long documentId) {
        return findOwned(userId, documentId);
    }

    @Transactional(readOnly = true)
    public InputStream download(Long userId, Long documentId) {

        Document document = findOwned(userId, documentId);

        try {
            return storage.load(document.getStorageKey());
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Document file not found.");
        }
    }

    @Transactional
    public void delete(Long userId, Long documentId) {

        Document document = findOwned(userId, documentId);

        try {
            storage.delete(document.getStorageKey());
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to delete document file.");
        }

        repository.delete(document);
    }

    private Document findOwned(Long userId, Long documentId) {

        return repository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Document not found."));
    }

    private String detectType(byte[] bytes) {

        if (bytes.length >= 5
                && bytes[0] == '%'
                && bytes[1] == 'P'
                && bytes[2] == 'D'
                && bytes[3] == 'F'
                && bytes[4] == '-') {
            return "application/pdf";
        }

        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }

        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 'P'
                && bytes[2] == 'N'
                && bytes[3] == 'G'
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {
            return "image/png";
        }

        return null;
    }
}
