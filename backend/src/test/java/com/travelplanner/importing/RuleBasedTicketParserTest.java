package com.travelplanner.importing;

import static org.assertj.core.api.Assertions.assertThat;

import com.travelplanner.booking.BookingType;
import com.travelplanner.geo.AirportDirectory;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class RuleBasedTicketParserTest {

    private static RuleBasedTicketParser parser;

    @BeforeAll
    static void setUp() {
        AirportDirectory airports = new AirportDirectory();
        airports.load();
        parser = new RuleBasedTicketParser(airports);
    }

    @Test
    @DisplayName("reads a flight confirmation in full")
    void parsesFlight() {
        String ticket = """
                Lufthansa e-Ticket and Boarding Pass
                Booking reference: XK7T2Q
                Passenger: ALEX TRAVELLER

                Flight LH 1130      Frankfurt (FRA)  ->  Barcelona (BCN)
                Departure: 12 Apr 2026   14:35
                Seat: 23A      Gate B42
                Total paid: EUR 189,40
                """;

        ParsedBooking booking = parser.parse(ticket).getFirst();

        assertThat(booking.type()).isEqualTo(BookingType.FLIGHT);
        assertThat(booking.vehicleNumber()).isEqualTo("LH1130");
        assertThat(booking.provider()).isEqualTo("Lufthansa");
        assertThat(booking.confirmationCode()).isEqualTo("XK7T2Q");
        assertThat(booking.seat()).isEqualTo("23A");
        assertThat(booking.priceAmount()).isEqualByComparingTo("189.40");
        assertThat(booking.priceCurrency()).isEqualTo("EUR");
        assertThat(booking.origin().getCity()).isEqualTo("Frankfurt");
        assertThat(booking.place().getCity()).isEqualTo("Barcelona");
        assertThat(booking.place().hasCoordinates()).isTrue();
        assertThat(booking.startsAt()).isEqualTo("2026-04-12T14:35");
        assertThat(booking.needsReview()).isFalse();
    }

    @Test
    @DisplayName("reads both legs of a return flight")
    void parsesReturnFlight() {
        String ticket = """
                easyJet booking confirmation
                Booking reference: EZY88213

                Outbound  U2 2841   LGW - FCO    03 Jun 2026  06:40
                Return    U2 2842   FCO - LGW    10 Jun 2026  20:15
                """;

        List<ParsedBooking> bookings = parser.parse(ticket);

        assertThat(bookings).hasSize(2);
        assertThat(bookings.get(0).origin().getCity()).isEqualTo("London");
        assertThat(bookings.get(0).place().getCity()).isEqualTo("Rome");
        assertThat(bookings.get(0).startsAt()).isEqualTo("2026-06-03T06:40");
        assertThat(bookings.get(1).origin().getCity()).isEqualTo("Rome");
        assertThat(bookings.get(1).place().getCity()).isEqualTo("London");
        assertThat(bookings.get(1).startsAt()).isEqualTo("2026-06-10T20:15");
    }

    @Test
    @DisplayName("reads a hotel booking including its check-out date")
    void parsesHotel() {
        String confirmation = """
                Booking.com confirmation
                Hotel Arts Barcelona
                Carrer de la Marina 19-21, Barcelona, Spain

                Confirmation number: 4471829365
                Check-in:  12 April 2026
                Check-out: 19 April 2026
                7 nights, Double Room with Sea View
                Total price: 1.248,00 EUR
                """;

        ParsedBooking booking = parser.parse(confirmation).getFirst();

        assertThat(booking.type()).isEqualTo(BookingType.HOTEL);
        assertThat(booking.title()).isEqualTo("Hotel Arts Barcelona");
        assertThat(booking.startsAt().toLocalDate()).isEqualTo("2026-04-12");
        assertThat(booking.endsAt().toLocalDate()).isEqualTo("2026-04-19");
        assertThat(booking.place().getCity()).isEqualTo("Barcelona");
        assertThat(booking.place().getCountryCode()).isEqualTo("ES");
        assertThat(booking.priceAmount()).isEqualByComparingTo("1248.00");
    }

    @Test
    @DisplayName("works out the check-out date from a night count")
    void derivesCheckoutFromNights() {
        String confirmation = """
                Hotel Lisboa Plaza, Lisbon
                Check-in: 02 May 2026
                3 nights
                """;

        ParsedBooking booking = parser.parse(confirmation).getFirst();

        assertThat(booking.endsAt().toLocalDate()).isEqualTo("2026-05-05");
    }

    @Test
    @DisplayName("recognises a restaurant reservation")
    void parsesRestaurant() {
        String confirmation = """
                TheFork reservation confirmed
                Restaurant Tickets, Barcelona
                Table for 2 on 14 Apr 2026 at 8:30 PM
                """;

        ParsedBooking booking = parser.parse(confirmation).getFirst();

        assertThat(booking.type()).isEqualTo(BookingType.RESTAURANT);
        assertThat(booking.place().getCity()).isEqualTo("Barcelona");
        assertThat(booking.startsAt()).isEqualTo("2026-04-14T20:30");
    }

    @Test
    @DisplayName("recognises an activity ticket")
    void parsesActivity() {
        String confirmation = """
                GetYourGuide voucher
                Sagrada Familia guided tour
                Admission for 2 - Barcelona
                Valid 13 Apr 2026, 10:30
                Booking reference: GYG4471X
                EUR 78.00
                """;

        ParsedBooking booking = parser.parse(confirmation).getFirst();

        assertThat(booking.type()).isEqualTo(BookingType.ACTIVITY);
        assertThat(booking.place().getCity()).isEqualTo("Barcelona");
        assertThat(booking.confirmationCode()).isEqualTo("GYG4471X");
    }

    @Test
    @DisplayName("reads a calendar invite via the ics reader")
    void parsesCalendarInvite() {
        String ics = """
                BEGIN:VCALENDAR
                BEGIN:VEVENT
                SUMMARY:Flight LH 1130 FRA to BCN
                DTSTART:20260412T143500Z
                LOCATION:Frankfurt Airport
                END:VEVENT
                END:VCALENDAR
                """;

        ParsedBooking booking = parser.parse(IcsReader.toPlainText(ics)).getFirst();

        assertThat(booking.type()).isEqualTo(BookingType.FLIGHT);
        assertThat(booking.origin().getCity()).isEqualTo("Frankfurt");
        assertThat(booking.place().getCity()).isEqualTo("Barcelona");
        assertThat(booking.startsAt()).isEqualTo("2026-04-12T14:35");
    }

    @Test
    @DisplayName("says what is missing rather than guessing")
    void reportsMissingDetails() {
        ParsedBooking booking = parser.parse("Some unidentifiable receipt text").getFirst();

        assertThat(booking.type()).isEqualTo(BookingType.OTHER);
        assertThat(booking.needsReview()).isTrue();
        assertThat(booking.warnings()).isNotEmpty();
    }

    @Test
    @DisplayName("reads amounts in both European and Anglo notation")
    void parsesAmountNotations() {
        assertThat(RuleBasedTicketParser.parseAmount("1.248,00"))
                .isEqualByComparingTo(new BigDecimal("1248.00"));
        assertThat(RuleBasedTicketParser.parseAmount("1,248.00"))
                .isEqualByComparingTo(new BigDecimal("1248.00"));
        assertThat(RuleBasedTicketParser.parseAmount("189,40"))
                .isEqualByComparingTo(new BigDecimal("189.40"));
        assertThat(RuleBasedTicketParser.parseAmount("189.40"))
                .isEqualByComparingTo(new BigDecimal("189.40"));
        assertThat(RuleBasedTicketParser.parseAmount("1.248"))
                .isEqualByComparingTo(new BigDecimal("1248"));
    }
}
