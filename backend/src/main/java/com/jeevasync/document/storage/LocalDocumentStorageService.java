
package com.jeevasync.document.storage;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

import jakarta.annotation.PostConstruct;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class LocalDocumentStorageService implements DocumentStorageService {

    private final Path storageDirectory;

    public LocalDocumentStorageService(
            @Value("${app.storage.location}") String storageLocation) {

        this.storageDirectory = Path.of(storageLocation)
                .toAbsolutePath()
                .normalize();
    }

    @PostConstruct
    public void initialize() throws IOException {
        Files.createDirectories(storageDirectory);
    }

    @Override
    public void store(String storageKey, InputStream inputStream, long size)
            throws IOException {

        Path destination = resolveSafePath(storageKey);

        if (Files.exists(destination)) {
            throw new IOException("Document already exists.");
        }

        try {
            Files.copy(inputStream, destination);

            if (Files.size(destination) != size) {
                Files.deleteIfExists(destination);
                throw new IOException("Stored document size mismatch.");
            }

        } catch (IOException exception) {
            Files.deleteIfExists(destination);
            throw exception;
        }
    }

    @Override
    public InputStream load(String storageKey) throws IOException {
        Path file = resolveSafePath(storageKey);

        if (!Files.isRegularFile(file)) {
            throw new IOException("Document not found.");
        }

        return Files.newInputStream(file, StandardOpenOption.READ);
    }

    @Override
    public void delete(String storageKey) throws IOException {
        Path file = resolveSafePath(storageKey);
        Files.deleteIfExists(file);
    }

    private Path resolveSafePath(String storageKey) throws IOException {

        try {
            UUID.fromString(storageKey);
        } catch (IllegalArgumentException exception) {
            throw new IOException("Invalid document storage key.");
        }

        Path resolvedPath = storageDirectory.resolve(storageKey).normalize();

        if (!resolvedPath.getParent().equals(storageDirectory)) {
            throw new IOException("Invalid document storage path.");
        }

        return resolvedPath;
    }
}
