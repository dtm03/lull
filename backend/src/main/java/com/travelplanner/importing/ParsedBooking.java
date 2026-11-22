package com.travelplanner.importing;

import com.travelplanner.booking.BookingType;
import com.travelplanner.booking.Place;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A booking the parser believes it found in a document, before the user has confirmed it.
 *
 * <p>Times are the wall-clock times printed on the ticket. They are kept as
 * {@link LocalDateTime} here precisely because a ticket never tells us its time zone.
 */
public record ParsedBooking(
        BookingType type,
        String title,
        String provider,
        String confirmationCode,
        LocalDateTime startsAt,
        LocalDateTime endsAt,
        Place place,
        Place origin,
        String carrierCode,
        String vehicleNumber,
        String seat,
        BigDecimal priceAmount,
        String priceCurrency,
        int confidence,
        List<String> warnings) {

    public static Builder builder(BookingType type) {
        return new Builder(type);
    }

    /** How sure the parser is, used to decide whether the user must review the import. */
    public boolean needsReview() {
        return confidence < 70;
    }

    public static final class Builder {

        private final BookingType type;
        private final List<String> warnings = new ArrayList<>();
        private String title;
        private String provider;
        private String confirmationCode;
        private LocalDateTime startsAt;
        private LocalDateTime endsAt;
        private Place place = new Place();
        private Place origin = new Place();
        private String carrierCode;
        private String vehicleNumber;
        private String seat;
        private BigDecimal priceAmount;
        private String priceCurrency;

        private Builder(BookingType type) {
            this.type = type;
        }

        public Builder title(String value) {
            this.title = value;
            return this;
        }

        public Builder provider(String value) {
            this.provider = value;
            return this;
        }

        public Builder confirmationCode(String value) {
            this.confirmationCode = value;
            return this;
        }

        public Builder startsAt(LocalDateTime value) {
            this.startsAt = value;
            return this;
        }

        public Builder endsAt(LocalDateTime value) {
            this.endsAt = value;
            return this;
        }

        public Builder place(Place value) {
            this.place = value == null ? new Place() : value;
            return this;
        }

        public Builder origin(Place value) {
            this.origin = value == null ? new Place() : value;
            return this;
        }

        public Builder carrierCode(String value) {
            this.carrierCode = value;
            return this;
        }

        public Builder vehicleNumber(String value) {
            this.vehicleNumber = value;
            return this;
        }

        public Builder seat(String value) {
            this.seat = value;
            return this;
        }

        public Builder price(BigDecimal amount, String currency) {
            this.priceAmount = amount;
            this.priceCurrency = currency;
            return this;
        }

        public Builder warn(String message) {
            this.warnings.add(message);
            return this;
        }

        public ParsedBooking build() {
            int confidence = 25;
            if (startsAt != null) {
                confidence += 30;
            }
            if (!place.isEmpty()) {
                confidence += 25;
            }
            if (confirmationCode != null) {
                confidence += 10;
            }
            if (priceAmount != null) {
                confidence += 5;
            }
            if (vehicleNumber != null) {
                confidence += 5;
            }
            if (startsAt == null) {
                warnings.add("No date found, so this cannot be placed on a trip automatically");
            }
            if (place.isEmpty()) {
                warnings.add("No location found");
            }
            return new ParsedBooking(type, title == null ? "Imported booking" : title, provider,
                    confirmationCode, startsAt, endsAt, place, origin, carrierCode, vehicleNumber,
                    seat, priceAmount, priceCurrency, Math.min(confidence, 100),
                    List.copyOf(warnings));
        }
    }
}
