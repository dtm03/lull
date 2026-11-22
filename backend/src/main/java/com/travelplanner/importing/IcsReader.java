package com.travelplanner.importing;

import java.util.ArrayList;
import java.util.List;

/**
 * Flattens a calendar invite into plain text.
 *
 * <p>Airlines and hotels commonly attach an .ics file to their confirmation emails, and its
 * SUMMARY/LOCATION/DTSTART fields are far more reliable than prose. Rather than modelling
 * calendars properly, the fields are unfolded into lines that the ticket parser already
 * understands.
 */
final class IcsReader {

    private IcsReader() {}

    static String toPlainText(String ics) {
        if (ics == null || !ics.contains("BEGIN:VEVENT")) {
            return ics == null ? "" : ics;
        }
        List<String> out = new ArrayList<>();
        for (String line : unfold(ics)) {
            int colon = line.indexOf(':');
            if (colon < 0) {
                continue;
            }
            String property = line.substring(0, colon).toUpperCase();
            String value = unescape(line.substring(colon + 1).trim());
            if (value.isEmpty()) {
                continue;
            }
            if (property.startsWith("SUMMARY")) {
                out.add(value);
            } else if (property.startsWith("LOCATION")) {
                out.add("Location: " + value);
            } else if (property.startsWith("DESCRIPTION")) {
                out.add(value);
            } else if (property.startsWith("DTSTART")) {
                out.add("Start: " + formatStamp(value));
            } else if (property.startsWith("DTEND")) {
                out.add("End: " + formatStamp(value));
            } else if (property.startsWith("UID") && value.length() <= 40) {
                out.add("Reference: " + value);
            }
        }
        return String.join("\n", out);
    }

    /** Long iCalendar values are wrapped onto continuation lines that start with a space. */
    private static List<String> unfold(String ics) {
        List<String> lines = new ArrayList<>();
        for (String raw : ics.replace("\r", "").split("\n")) {
            if ((raw.startsWith(" ") || raw.startsWith("\t")) && !lines.isEmpty()) {
                lines.set(lines.size() - 1, lines.getLast() + raw.substring(1));
            } else {
                lines.add(raw);
            }
        }
        return lines;
    }

    /** Rewrites 20260412T143500Z as 2026-04-12 14:35 so the date patterns pick it up. */
    private static String formatStamp(String value) {
        String digits = value.replaceAll("[^0-9]", "");
        if (digits.length() < 8) {
            return value;
        }
        String date = digits.substring(0, 4) + "-" + digits.substring(4, 6) + "-"
                + digits.substring(6, 8);
        if (digits.length() >= 12) {
            return date + " " + digits.substring(8, 10) + ":" + digits.substring(10, 12);
        }
        return date;
    }

    private static String unescape(String value) {
        return value.replace("\\n", "\n").replace("\\,", ",").replace("\\;", ";")
                .replace("\\\\", "\\");
    }
}
