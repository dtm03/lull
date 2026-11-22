package com.travelplanner.importing;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class TextDatesTest {

    @Test
    @DisplayName("reads the date formats that actually turn up on tickets")
    void readsCommonFormats() {
        assertThat(firstDate("Departure 2026-04-12")).isEqualTo(LocalDate.of(2026, 4, 12));
        assertThat(firstDate("Abflug 12.04.2026")).isEqualTo(LocalDate.of(2026, 4, 12));
        assertThat(firstDate("Departure 12 Apr 2026")).isEqualTo(LocalDate.of(2026, 4, 12));
        assertThat(firstDate("Departure April 12, 2026")).isEqualTo(LocalDate.of(2026, 4, 12));
        assertThat(firstDate("BOARDING 12APR26")).isEqualTo(LocalDate.of(2026, 4, 12));
    }

    @Test
    @DisplayName("treats dots as day-first, since that is the only way they are written")
    void dotsAreDayFirst() {
        assertThat(firstDate("05.11.2026")).isEqualTo(LocalDate.of(2026, 11, 5));
    }

    @Test
    @DisplayName("reads German month names")
    void readsGermanMonths() {
        assertThat(firstDate("Hinflug 3. Okt 2026")).isEqualTo(LocalDate.of(2026, 10, 3));
        assertThat(firstDate("Termin 24 Dez 2026")).isEqualTo(LocalDate.of(2026, 12, 24));
    }

    @Test
    @DisplayName("ignores numbers that cannot be a travel date")
    void ignoresImplausibleDates() {
        assertThat(TextDates.findDates("Order 1999-01-01")).isEmpty();
        assertThat(TextDates.findDates("Version 45.99.2026")).isEmpty();
    }

    @Test
    @DisplayName("pairs a date with the time printed next to it")
    void pairsDateWithNearbyTime() {
        String text = "Departure: 12 Apr 2026   14:35";
        var date = TextDates.findDates(text).getFirst();
        var combined = TextDates.withNearbyTime(date, TextDates.findTimes(text), 120);
        assertThat(combined).isEqualTo(LocalDate.of(2026, 4, 12).atTime(14, 35));
    }

    @Test
    @DisplayName("falls back to midday when the ticket gives no time")
    void fallsBackToMidday() {
        String text = "Admission valid 12 Apr 2026";
        var date = TextDates.findDates(text).getFirst();
        assertThat(TextDates.withNearbyTime(date, TextDates.findTimes(text), 120).getHour())
                .isEqualTo(12);
    }

    @Test
    @DisplayName("reads 12-hour times with am/pm")
    void readsMeridiemTimes() {
        assertThat(TextDates.findTimes("Dinner at 7:30 PM").getFirst().value().getHour())
                .isEqualTo(19);
        assertThat(TextDates.findTimes("Breakfast 7:30 AM").getFirst().value().getHour())
                .isEqualTo(7);
        assertThat(TextDates.findTimes("Midnight 12:00 AM").getFirst().value().getHour())
                .isEqualTo(0);
    }

    @Test
    @DisplayName("finds a labelled date whichever alternative in the label matched")
    void labelAlternativesAllCapture() {
        // Regression: the alternatives used to bind loosely, so matching anything other than the
        // last branch returned an empty capture group.
        assertThat(TextDates.labelled("Check-out: 19 April 2026", "check[\\s-]?out|departure"))
                .contains(LocalDate.of(2026, 4, 19));
        assertThat(TextDates.labelled("Departure: 19 April 2026", "check[\\s-]?out|departure"))
                .contains(LocalDate.of(2026, 4, 19));
    }

    @Test
    @DisplayName("returns nothing rather than failing on empty input")
    void toleratesEmptyInput() {
        assertThat(TextDates.findDates(null)).isEmpty();
        assertThat(TextDates.findDates("")).isEmpty();
        assertThat(TextDates.labelled("no dates here", "check[\\s-]?in")).isEmpty();
    }

    private static LocalDate firstDate(String text) {
        return TextDates.findDates(text).getFirst().value();
    }
}
