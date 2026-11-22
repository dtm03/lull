package com.travelplanner.importing;

import com.travelplanner.booking.Booking;
import com.travelplanner.booking.BookingRepository;
import com.travelplanner.booking.BookingSource;
import com.travelplanner.booking.BookingType;
import com.travelplanner.booking.dto.BookingDtos.BookingDto;
import com.travelplanner.document.Document;
import com.travelplanner.document.DocumentRepository;
import com.travelplanner.document.DocumentStorage;
import com.travelplanner.document.ParseStatus;
import com.travelplanner.importing.dto.ImportDtos.ImportResponse;
import com.travelplanner.importing.dto.ImportDtos.ImportedBookingDto;
import com.travelplanner.importing.dto.ImportDtos.SuggestionDto;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Turns an uploaded ticket into draft bookings sitting in the user's inbox, each with a ranked
 * list of trips it could belong to.
 *
 * <p>Drafts are persisted rather than held in memory, so an import survives closing the app and
 * the user can take their time filing it.
 */
@Service
public class ImportService {

    /** Ticket times are wall-clock times with no zone, so they are stored as-is against UTC. */
    private static final ZoneOffset TICKET_TIME_BASE = ZoneOffset.UTC;

    private final DocumentTextExtractor extractor;
    private final TicketParser parser;
    private final TripSuggestionService suggestions;
    private final DocumentRepository documents;
    private final DocumentStorage storage;
    private final BookingRepository bookings;

    public ImportService(DocumentTextExtractor extractor, TicketParser parser,
            TripSuggestionService suggestions, DocumentRepository documents,
            DocumentStorage storage, BookingRepository bookings) {
        this.extractor = extractor;
        this.parser = parser;
        this.suggestions = suggestions;
        this.documents = documents;
        this.storage = storage;
        this.bookings = bookings;
    }

    @Transactional
    public ImportResponse importFile(UUID userId, String fileName, String contentType,
            byte[] content) {
        DocumentTextExtractor.Extraction extraction =
                extractor.extract(fileName, contentType, content);

        Document document = new Document();
        document.setOwnerId(userId);
        document.setOriginalName(fileName == null ? "upload" : fileName);
        document.setContentType(contentType);
        document.setSizeBytes(content.length);
        document.setStoragePath(storage.store(userId, fileName, content));
        document.setExtractedText(extraction.text());
        document.setParseError(extraction.failureReason());
        documents.save(document);

        List<ParsedBooking> drafts = extraction.hasText()
                ? parser.parse(extraction.text())
                : List.of();

        if (drafts.isEmpty()) {
            Booking placeholder = placeholderFor(userId, document, extraction.source());
            document.setParseStatus(ParseStatus.NEEDS_REVIEW);
            documents.save(document);
            return new ImportResponse(document.getId(), ParseStatus.NEEDS_REVIEW,
                    extraction.failureReason() != null
                            ? extraction.failureReason()
                            : "Nothing could be read from this file, so fill in the details yourself",
                    List.of(describe(placeholder, 0, List.of("Added as a blank booking"), userId)));
        }

        List<ImportedBookingDto> imported = new ArrayList<>();
        boolean anyNeedsReview = false;
        for (ParsedBooking draft : drafts) {
            Booking saved = persist(userId, draft, document.getId(), extraction.source());
            anyNeedsReview |= draft.needsReview();
            imported.add(describe(saved, draft.confidence(), draft.warnings(), userId));
        }

        ParseStatus status = anyNeedsReview ? ParseStatus.NEEDS_REVIEW : ParseStatus.PARSED;
        document.setParseStatus(status);
        documents.save(document);

        return new ImportResponse(document.getId(), status, summarise(imported, status), imported);
    }

    /** Same pipeline as a file import, for text pasted straight into the app. */
    @Transactional
    public ImportResponse importText(UUID userId, String text) {
        List<ParsedBooking> drafts = parser.parse(text);
        if (drafts.isEmpty()) {
            return new ImportResponse(null, ParseStatus.FAILED,
                    "No booking could be recognised in that text", List.of());
        }
        List<ImportedBookingDto> imported = new ArrayList<>();
        boolean anyNeedsReview = false;
        for (ParsedBooking draft : drafts) {
            Booking saved = persist(userId, draft, null, BookingSource.IMPORT_TEXT);
            anyNeedsReview |= draft.needsReview();
            imported.add(describe(saved, draft.confidence(), draft.warnings(), userId));
        }
        ParseStatus status = anyNeedsReview ? ParseStatus.NEEDS_REVIEW : ParseStatus.PARSED;
        return new ImportResponse(null, status, summarise(imported, status), imported);
    }

    private Booking persist(UUID userId, ParsedBooking draft, UUID documentId,
            BookingSource source) {
        Booking booking = new Booking();
        booking.setCreatedBy(userId);
        booking.setDocumentId(documentId);
        booking.setSource(source);
        booking.setType(draft.type());
        booking.setTitle(draft.title());
        booking.setProvider(draft.provider());
        booking.setConfirmationCode(draft.confirmationCode());
        booking.setStartsAt(toInstant(draft.startsAt()));
        booking.setEndsAt(toInstant(draft.endsAt()));
        booking.setPlace(draft.place());
        booking.setOrigin(draft.origin());
        booking.setCarrierCode(draft.carrierCode());
        booking.setVehicleNumber(draft.vehicleNumber());
        booking.setSeat(draft.seat());
        booking.setPriceAmount(draft.priceAmount());
        booking.setPriceCurrency(draft.priceCurrency());
        booking.setAddress(draft.place().getName());
        return bookings.save(booking);
    }

    private Booking placeholderFor(UUID userId, Document document, BookingSource source) {
        Booking booking = new Booking();
        booking.setCreatedBy(userId);
        booking.setDocumentId(document.getId());
        booking.setSource(source);
        booking.setType(BookingType.OTHER);
        booking.setTitle(document.getOriginalName());
        return bookings.save(booking);
    }

    private ImportedBookingDto describe(Booking booking, int confidence, List<String> warnings,
            UUID userId) {
        List<SuggestionDto> matches = suggestions.suggestFor(userId, booking).stream()
                .map(SuggestionDto::from)
                .toList();
        return new ImportedBookingDto(BookingDto.from(booking), confidence, warnings, matches);
    }

    private static String summarise(List<ImportedBookingDto> imported, ParseStatus status) {
        int count = imported.size();
        String noun = count == 1 ? "booking" : "bookings";
        boolean anySuggestion = imported.stream().anyMatch(item -> !item.suggestions().isEmpty());
        if (status == ParseStatus.NEEDS_REVIEW) {
            return "Found " + count + " " + noun + ", but please check the details";
        }
        return anySuggestion
                ? "Found " + count + " " + noun + " and a trip they may belong to"
                : "Found " + count + " " + noun;
    }

    private static java.time.Instant toInstant(LocalDateTime value) {
        return value == null ? null : value.toInstant(TICKET_TIME_BASE);
    }
}
