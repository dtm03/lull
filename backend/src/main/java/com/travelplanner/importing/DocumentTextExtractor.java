package com.travelplanner.importing;

import com.travelplanner.booking.BookingSource;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Gets readable text out of an uploaded file so the parser has something to work with. */
@Component
public class DocumentTextExtractor {

    private static final Logger log = LoggerFactory.getLogger(DocumentTextExtractor.class);

    /**
     * @param text  the extracted text, empty when the format carries no text layer
     * @param source how the booking should be labelled once imported
     * @param failureReason why nothing could be read, or {@code null} on success
     */
    public record Extraction(String text, BookingSource source, String failureReason) {

        public boolean hasText() {
            return text != null && !text.isBlank();
        }
    }

    public Extraction extract(String fileName, String contentType, byte[] content) {
        String name = fileName == null ? "" : fileName.toLowerCase(Locale.ROOT);
        String type = contentType == null ? "" : contentType.toLowerCase(Locale.ROOT);

        if (name.endsWith(".pdf") || type.contains("pdf")) {
            return extractPdf(content);
        }
        if (name.endsWith(".ics") || type.contains("calendar")) {
            return new Extraction(IcsReader.toPlainText(asString(content)), BookingSource.IMPORT_ICS,
                    null);
        }
        if (name.endsWith(".txt") || name.endsWith(".eml") || name.endsWith(".html")
                || type.startsWith("text/") || type.contains("message/rfc822")) {
            return new Extraction(stripHtml(asString(content)), BookingSource.IMPORT_TEXT, null);
        }
        if (type.startsWith("image/")) {
            return new Extraction("", BookingSource.IMPORT_IMAGE,
                    "Screenshots cannot be read automatically yet, so please fill this in by hand");
        }
        return new Extraction(stripHtml(asString(content)), BookingSource.IMPORT_TEXT, null);
    }

    private Extraction extractPdf(byte[] content) {
        try (PDDocument pdf = Loader.loadPDF(content)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            return new Extraction(stripper.getText(pdf), BookingSource.IMPORT_PDF, null);
        } catch (IOException | RuntimeException e) {
            log.warn("Could not read PDF: {}", e.getMessage());
            return new Extraction("", BookingSource.IMPORT_PDF,
                    "This PDF could not be read. It may be a scan rather than a text document.");
        }
    }

    private static String asString(byte[] content) {
        return new String(content, StandardCharsets.UTF_8);
    }

    /** Email confirmations are usually HTML; the tags get in the parser's way. */
    private static String stripHtml(String raw) {
        if (!raw.contains("<") || !raw.contains(">")) {
            return raw;
        }
        return raw.replaceAll("(?is)<(script|style)[^>]*>.*?</\\1>", " ")
                .replaceAll("(?i)<br\\s*/?>|</p>|</div>|</tr>", "\n")
                .replaceAll("<[^>]+>", " ")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&")
                .replace("&euro;", "\u20ac")
                .replace("&pound;", "\u00a3")
                .replaceAll("[ \\t]{2,}", " ");
    }
}
