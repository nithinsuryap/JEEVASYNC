package com.jeevasync.extraction.service;

import java.io.IOException;
import java.io.InputStream;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.io.ByteArrayInputStream;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.jeevasync.document.entity.Document;
import com.jeevasync.document.repository.DocumentRepository;
import com.jeevasync.document.storage.DocumentStorageService;
import com.jeevasync.extraction.dto.ExtractionResponse;

@Service
public class PdfExtractionService {

    private static final String PDF_CONTENT_TYPE = "application/pdf";
    private static final int MAX_PAGES = 20;
    private static final float OCR_DPI = 200;
    private static final double MAX_RENDERED_PIXELS = 40_000_000;

    private final DocumentRepository documentRepository;
    private final DocumentStorageService storage;
    private final TesseractOcrService ocr;

    public PdfExtractionService(
            DocumentRepository documentRepository,
            DocumentStorageService storage,
            TesseractOcrService ocr) {
        this.documentRepository = documentRepository;
        this.storage = storage;
        this.ocr = ocr;
    }

    @Transactional(readOnly = true)
    public ExtractionResponse extract(Long userId, Long documentId) {
        Document document = documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Document not found."));

        if (!PDF_CONTENT_TYPE.equalsIgnoreCase(document.getContentType())
                && !isSupportedImage(document.getContentType())) {
            throw new ResponseStatusException(
                    HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Only PDF, JPG, JPEG and PNG documents can be extracted.");
        }

        try (InputStream input = storage.load(document.getStorageKey())) {
            byte[] pdfBytes = input.readAllBytes();
            if (isSupportedImage(document.getContentType())) {
                return extractImage(document, pdfBytes);
            }
            return extractText(document, pdfBytes);
        } catch (IOException e) {
            return failure(document, "Unable to read or process this PDF.");
        }
    }

    private boolean isSupportedImage(String contentType) {
        return "image/jpeg".equalsIgnoreCase(contentType)
                || "image/png".equalsIgnoreCase(contentType);
    }

    private ExtractionResponse extractImage(Document document, byte[] imageBytes) {
        try (ByteArrayInputStream input = new ByteArrayInputStream(imageBytes)) {
            BufferedImage image = ImageIO.read(input);
            if (image == null) {
                return failure(document, "This image is invalid or damaged.", 1);
            }
            try {
                ocr.verifyAvailable();
                String text = ocr.recognize(image);
                if (text == null || text.isBlank()) {
                    return new ExtractionResponse(
                            document.getId(),
                            document.getOriginalFilename(),
                            1,
                            0,
                            "",
                            "OCR_REQUIRED",
                            "No readable text could be extracted by OCR.");
                }
                return success(document, 1, 1, text);
            } catch (RuntimeException | LinkageError e) {
                return failure(
                        document,
                        "OCR is unavailable or failed. Check the Tesseract installation and configured language.",
                        1);
            } finally {
                image.flush();
            }
        } catch (IOException e) {
            return failure(document, "Unable to read or process this image.", 1);
        }
    }

    private ExtractionResponse extractText(Document document, byte[] pdfBytes) {
        try (PDDocument pdf = Loader.loadPDF(pdfBytes)) {
            int pageCount = pdf.getNumberOfPages();
            int pagesToProcess = Math.min(pageCount, MAX_PAGES);
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setStartPage(1);
            stripper.setEndPage(pagesToProcess);
            String embeddedText = stripper.getText(pdf);

            if (!embeddedText.isBlank()) {
                return success(document, pageCount, pagesToProcess, embeddedText);
            }

            PDFRenderer renderer = new PDFRenderer(pdf);
            StringBuilder extractedText = new StringBuilder();
            boolean ocrAvailable = false;

            for (int pageIndex = 0; pageIndex < pagesToProcess; pageIndex++) {
                PDPage page = pdf.getPage(pageIndex);
                if (!isPageSizeSupported(page.getCropBox())) {
                    return failure(
                            document,
                            "A PDF page is too large to process safely.",
                            pageCount);
                }

                BufferedImage image;
                try {
                    image = renderer.renderImageWithDPI(
                            pageIndex, OCR_DPI, ImageType.GRAY);
                } catch (IOException | RuntimeException e) {
                    return failure(
                            document,
                            "This PDF could not be rendered for OCR.",
                            pageCount);
                }

                try {
                    if (!ocrAvailable) {
                        ocr.verifyAvailable();
                        ocrAvailable = true;
                    }
                    appendPageText(extractedText, ocr.recognize(image));
                } catch (RuntimeException | LinkageError e) {
                    return failure(
                            document,
                            "OCR is unavailable or failed. Check the Tesseract installation and configured language.",
                            pageCount);
                } finally {
                    image.flush();
                }
            }

            String text = extractedText.toString();
            if (text.isBlank()) {
                return new ExtractionResponse(
                        document.getId(),
                        document.getOriginalFilename(),
                        pageCount,
                        0,
                        "",
                        "OCR_REQUIRED",
                        pageLimitMessage(
                                "No readable text could be extracted by OCR.",
                                pageCount,
                                pagesToProcess));
            }

            return success(document, pageCount, pagesToProcess, text);
        } catch (InvalidPasswordException e) {
            return failure(document, "This PDF is password-protected and cannot be extracted.");
        } catch (IOException | RuntimeException e) {
            return failure(document, "This PDF is invalid or damaged and could not be processed.");
        }
    }

    private boolean isPageSizeSupported(PDRectangle cropBox) {
        double scale = OCR_DPI / 72.0;
        double width = cropBox.getWidth() * scale;
        double height = cropBox.getHeight() * scale;
        return width > 0 && height > 0 && width * height <= MAX_RENDERED_PIXELS;
    }

    private ExtractionResponse success(
            Document document,
            int pageCount,
            int pagesToProcess,
            String text) {
        return new ExtractionResponse(
                document.getId(),
                document.getOriginalFilename(),
                pageCount,
                text.length(),
                text,
                "SUCCESS",
                pageLimitMessage("Text extracted successfully.", pageCount, pagesToProcess));
    }

    private void appendPageText(StringBuilder result, String pageText) {
        if (pageText == null || pageText.isBlank()) {
            return;
        }

        if (result.length() > 0 && result.charAt(result.length() - 1) != '\n') {
            result.append('\n');
        }
        result.append(pageText);
    }

    private String pageLimitMessage(String message, int pageCount, int pagesToProcess) {
        if (pageCount > pagesToProcess) {
            return message + " Only the first " + pagesToProcess
                    + " of " + pageCount + " pages were processed.";
        }
        return message;
    }

    private ExtractionResponse failure(Document document, String message) {
        return failure(document, message, 0);
    }

    private ExtractionResponse failure(Document document, String message, int pageCount) {
        return new ExtractionResponse(
                document.getId(),
                document.getOriginalFilename(),
                pageCount,
                0,
                "",
                "ERROR",
                message);
    }
}
