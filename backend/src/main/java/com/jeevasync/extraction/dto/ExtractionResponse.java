package com.jeevasync.extraction.dto;

public record ExtractionResponse(
        Long documentId,
        String filename,
        int pageCount,
        int characterCount,
        String extractedText,
        String status,
        String message) {
}
