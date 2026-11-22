package com.travelplanner.booking;

import com.travelplanner.trip.Trip;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "bookings")
@Getter
@Setter
public class Booking {

    @Id
    private UUID id = UUID.randomUUID();

    /** Null while an imported booking is still sitting in the user's inbox. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id")
    private Trip trip;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "document_id")
    private UUID documentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private BookingType type = BookingType.OTHER;

    @Column(nullable = false)
    private String title;

    private String notes;

    private String provider;

    @Column(name = "confirmation_code")
    private String confirmationCode;

    @Column(name = "starts_at")
    private Instant startsAt;

    @Column(name = "ends_at")
    private Instant endsAt;

    @Column(name = "time_zone")
    private String timeZone;

    private String address;

    @Embedded
    private Place place = new Place();

    @Embedded
    @AttributeOverrides({
            @AttributeOverride(name = "name", column = @Column(name = "origin_place_name")),
            @AttributeOverride(name = "city", column = @Column(name = "origin_city")),
            @AttributeOverride(name = "countryCode", column = @Column(name = "origin_country_code", length = 2)),
            @AttributeOverride(name = "latitude", column = @Column(name = "origin_latitude")),
            @AttributeOverride(name = "longitude", column = @Column(name = "origin_longitude")),
            @AttributeOverride(name = "iataCode", column = @Column(name = "origin_iata_code", length = 8))
    })
    private Place origin = new Place();

    @Column(name = "carrier_code", length = 8)
    private String carrierCode;

    @Column(name = "vehicle_number", length = 16)
    private String vehicleNumber;

    @Column(length = 16)
    private String seat;

    @Column(name = "booking_class")
    private String bookingClass;

    @Column(name = "price_amount")
    private BigDecimal priceAmount;

    @Column(name = "price_currency", length = 3)
    private String priceCurrency;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private BookingSource source = BookingSource.MANUAL;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    /** Hibernate hands back null for an all-null embeddable, so normalise on read. */
    public Place getPlace() {
        if (place == null) {
            place = new Place();
        }
        return place;
    }

    public Place getOrigin() {
        if (origin == null) {
            origin = new Place();
        }
        return origin;
    }
}
