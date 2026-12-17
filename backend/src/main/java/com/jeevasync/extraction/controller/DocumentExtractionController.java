package com.jeevasync.extraction.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jeevasync.extraction.dto.ExtractionResponse;
import com.jeevasync.extraction.service.PdfExtractionService;
import com.jeevasync.security.CurrentUser;

@RestController
@RequestMapping("/api/v1/documents")
public class DocumentExtractionController {

    private final PdfExtractionService extractionService;

    public DocumentExtractionController(PdfExtractionService extractionService) {
        this.extractionService = extractionService;
    }

    @GetMapping("/{documentId}/extract")
    public ExtractionResponse extract(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long documentId) {
        return extractionService.extract(CurrentUser.id(jwt), documentId);
    }
}
