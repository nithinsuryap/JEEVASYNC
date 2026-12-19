
package com.jeevasync.document.storage;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Path;

/**
 * Defines document storage operations.
 * Implementations can use local disk or cloud storage.
 */
public interface DocumentStorageService {

    /**
     * Store a document using a server-generated storage key.
     */
    void store(String storageKey, InputStream inputStream, long size)
            throws IOException;

    /**
     * Open a stored document for reading.
     */
    InputStream load(String storageKey) throws IOException;

    /**
     * Delete a stored document.
     */
    void delete(String storageKey) throws IOException;

}
