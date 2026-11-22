package com.travelplanner.importing;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.Year;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Finds dates and times in free-form ticket text.
 *
 * <p>Tickets print dates in wildly inconsistent ways, so rather than guessing a single format we
 * try a set of patterns and record where in the text each hit was found. Callers use those
 * positions to pair a date with the time that sits next to it.
 */
public final class TextDates {

    /** A value found in the text, together with the character offset it was found at. */
    public record Found<T>(T value, int index) {}

    private static final Map<String, Integer> MONTHS = Map.ofEntries(
            Map.entry("jan", 1), Map.entry("feb", 2), Map.entry("mar", 3), Map.entry("apr", 4),
            Map.entry("may", 5), Map.entry("jun", 6), Map.entry("jul", 7), Map.entry("aug", 8),
            Map.entry("sep", 9), Map.entry("oct", 10), Map.entry("nov", 11), Map.entry("dec", 12),
            // German month abbreviations, common on tickets bought in Germany/Austria/Switzerland.
            Map.entry("mär", 3), Map.entry("maer", 3), Map.entry("mai", 5), Map.entry("okt", 10),
            Map.entry("dez", 12), Map.entry("jän", 1));

    private record DatePattern(Pattern pattern, Function<Matcher, LocalDate> reader) {}

    private static final List<DatePattern> DATE_PATTERNS = List.of(
            // 2026-04-12
            new DatePattern(Pattern.compile("\\b(\\d{4})-(\\d{1,2})-(\\d{1,2})\\b"),
                    m -> date(num(m, 1), num(m, 2), num(m, 3))),
            // 12.04.2026 (day first) and 12/04/2026 or 04/12/2026
            new DatePattern(Pattern.compile("\\b(\\d{1,2})([./])(\\d{1,2})\\2(\\d{4})\\b"),
                    TextDates::readNumericDate),
            // 12 April 2026 / 12 Apr 2026 / 12.Apr.2026
            new DatePattern(Pattern.compile(
                    "\\b(\\d{1,2})[\\s.-]*([A-Za-zäöüÄÖÜ]{3,9})[\\s.-]*(\\d{4})\\b"),
                    m -> monthNameDate(num(m, 3), m.group(2), num(m, 1))),
            // April 12, 2026
            new DatePattern(Pattern.compile(
                    "\\b([A-Za-zäöüÄÖÜ]{3,9})\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b"),
                    m -> monthNameDate(num(m, 3), m.group(1), num(m, 2))),
            // 12APR26 - the compact form on boarding passes
            new DatePattern(Pattern.compile("\\b(\\d{1,2})([A-Za-z]{3})(\\d{2})\\b"),
                    m -> monthNameDate(2000 + num(m, 3), m.group(2), num(m, 1))));

    // 14:35, 2:35 PM, 1435h
    private static final Pattern TIME_PATTERN = Pattern.compile(
            "\\b(\\d{1,2}):(\\d{2})(?::\\d{2})?\\s*([AaPp]\\.?[Mm]\\.?)?");

    private TextDates() {}

    public static List<Found<LocalDate>> findDates(String text) {
        List<Found<LocalDate>> results = new ArrayList<>();
        if (text == null || text.isEmpty()) {
            return results;
        }
        for (DatePattern datePattern : DATE_PATTERNS) {
            Matcher matcher = datePattern.pattern().matcher(text);
            while (matcher.find()) {
                LocalDate date = datePattern.reader().apply(matcher);
                if (date != null && isPlausible(date) && notAlreadyFound(results, matcher.start())) {
                    results.add(new Found<>(date, matcher.start()));
                }
            }
        }
        results.sort((a, b) -> Integer.compare(a.index(), b.index()));
        return results;
    }

    public static List<Found<LocalTime>> findTimes(String text) {
        List<Found<LocalTime>> results = new ArrayList<>();
        Matcher matcher = TIME_PATTERN.matcher(text);
        while (matcher.find()) {
            int hour = num(matcher, 1);
            int minute = num(matcher, 2);
            String meridiem = matcher.group(3);
            if (meridiem != null) {
                boolean pm = meridiem.toLowerCase(Locale.ROOT).startsWith("p");
                if (pm && hour < 12) {
                    hour += 12;
                } else if (!pm && hour == 12) {
                    hour = 0;
                }
            }
            if (hour <= 23 && minute <= 59) {
                results.add(new Found<>(LocalTime.of(hour, minute), matcher.start()));
            }
        }
        return results;
    }

    /**
     * Combines a date with the closest time that appears after it, which is how tickets read
     * ("12 Apr 2026  14:35"). Falls back to midday so a date-only booking still sorts sensibly
     * within its day.
     */
    public static LocalDateTime withNearbyTime(Found<LocalDate> date,
            List<Found<LocalTime>> times, int maxDistance) {
        return times.stream()
                .filter(time -> time.index() > date.index()
                        && time.index() - date.index() <= maxDistance)
                .min((a, b) -> Integer.compare(a.index(), b.index()))
                .map(time -> date.value().atTime(time.value()))
                .orElseGet(() -> date.value().atTime(12, 0));
    }

    /**
     * Pulls a labelled date out of text, e.g. {@code labelled(text, "check.?in|arrival")}.
     *
     * <p>The label is wrapped in a group of its own: without it, alternatives in the caller's
     * pattern would bind only to the last branch and the capture would come back null.
     */
    public static Optional<LocalDate> labelled(String text, String labelRegex) {
        Matcher matcher = Pattern.compile(
                        "(?:" + labelRegex + ")\\s*[:\\-]?\\s*(?<rest>.{0,40})",
                        Pattern.CASE_INSENSITIVE | Pattern.DOTALL)
                .matcher(text);
        while (matcher.find()) {
            List<Found<LocalDate>> dates = findDates(matcher.group("rest"));
            if (!dates.isEmpty()) {
                return Optional.of(dates.getFirst().value());
            }
        }
        return Optional.empty();
    }

    private static LocalDate readNumericDate(Matcher matcher) {
        int first = num(matcher, 1);
        int second = num(matcher, 3);
        int year = num(matcher, 4);
        boolean dotSeparated = ".".equals(matcher.group(2));
        // Dots are day-first everywhere they are used. Slashes are ambiguous, so fall back to
        // month-first (US style) only when the first number cannot possibly be a month.
        boolean dayFirst = dotSeparated || first > 12;
        return dayFirst ? date(year, second, first) : date(year, first, second);
    }

    private static LocalDate monthNameDate(int year, String monthName, int day) {
        Integer month = MONTHS.get(normalizeMonth(monthName));
        return month == null ? null : date(year, month, day);
    }

    private static String normalizeMonth(String raw) {
        String lower = raw.toLowerCase(Locale.ROOT);
        return lower.length() > 4 ? lower.substring(0, 3) : lower;
    }

    private static LocalDate date(int year, int month, int day) {
        if (month < 1 || month > 12 || day < 1 || day > 31) {
            return null;
        }
        try {
            return LocalDate.of(year, month, day);
        } catch (RuntimeException e) {
            return null;
        }
    }

    /** Guards against version numbers and reference codes being read as dates. */
    private static boolean isPlausible(LocalDate date) {
        int currentYear = Year.now().getValue();
        return date.getYear() >= currentYear - 20 && date.getYear() <= currentYear + 5;
    }

    private static boolean notAlreadyFound(List<Found<LocalDate>> found, int index) {
        return found.stream().noneMatch(existing -> Math.abs(existing.index() - index) < 4);
    }

    private static int num(Matcher matcher, int group) {
        return Integer.parseInt(matcher.group(group));
    }
}
