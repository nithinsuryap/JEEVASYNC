package com.jeevasync.extraction.service;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;

@Service
public class TesseractOcrService {

    private final String executable;
    private final String language;
    private final String tessdataPath;

    public TesseractOcrService(
            @Value("${TESSERACT_EXECUTABLE:C:\\Program Files\\Tesseract-OCR\\tesseract.exe}")
            String executable,
            @Value("${TESSERACT_LANGUAGE:eng}") String language,
            @Value("${TESSDATA_PREFIX:C:\\Program Files\\Tesseract-OCR\\tessdata}")
            String tessdataPath) {
        this.executable = executable;
        this.language = language;
        this.tessdataPath = tessdataPath;
    }

    public void verifyAvailable() {
        Path dataPath = resolveTessdataPath();
        validateLanguageData(dataPath);
        Path executablePath = resolveExecutablePath();

        try {
            Process process = new ProcessBuilder(executablePath.toString(), "--version")
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .redirectError(ProcessBuilder.Redirect.DISCARD)
                    .start();

            if (!process.waitFor(5, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                throw new IllegalStateException("Tesseract did not respond in time.");
            }
            if (process.exitValue() != 0) {
                throw new IllegalStateException("Tesseract did not start successfully.");
            }
        } catch (IOException e) {
            throw new IllegalStateException("Tesseract executable is unavailable.", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Tesseract availability check was interrupted.", e);
        }
    }

    public String recognize(BufferedImage image) {
        Path dataPath = resolveTessdataPath();
        validateLanguageData(dataPath);

        try {
            Tesseract tesseract = new Tesseract();
            tesseract.setDatapath(dataPath.toString());
            tesseract.setLanguage(language);
            return tesseract.doOCR(image);
        } catch (TesseractException | LinkageError | RuntimeException e) {
            throw new IllegalStateException("Tesseract OCR could not process the image.", e);
        } catch (Error e) {
            if (!"Invalid memory access".equals(e.getMessage())) {
                throw e;
            }
            throw new IllegalStateException("Tesseract OCR could not process the image.", e);
        }
    }

    private Path resolveExecutablePath() {
        if (executable.isBlank()) {
            throw new IllegalStateException("Tesseract executable path is not configured.");
        }

        Path executablePath = Path.of(executable).toAbsolutePath().normalize();
        if (!Files.isRegularFile(executablePath)) {
            throw new IllegalStateException("Tesseract executable was not found at the configured path.");
        }
        return executablePath;
    }

    private Path resolveTessdataPath() {
        if (tessdataPath.isBlank()) {
            throw new IllegalStateException("Tesseract tessdata path is not configured.");
        }

        Path configuredPath = Path.of(tessdataPath).toAbsolutePath().normalize();
        if (!Files.isDirectory(configuredPath)) {
            throw new IllegalStateException("Configured Tesseract tessdata directory was not found.");
        }
        return configuredPath;
    }

    private void validateLanguageData(Path dataPath) {
        if (language.isBlank()) {
            throw new IllegalStateException("Tesseract language is not configured.");
        }

        for (String languageCode : language.split("\\+")) {
            if (!languageCode.matches("[A-Za-z0-9_]+")) {
                throw new IllegalStateException("Configured Tesseract language is invalid.");
            }
            if (!Files.isRegularFile(dataPath.resolve(languageCode + ".traineddata"))) {
                throw new IllegalStateException(
                        "Tesseract trained data is missing for language: " + languageCode);
            }
        }
    }
}
