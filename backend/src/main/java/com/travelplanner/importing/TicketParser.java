package com.travelplanner.importing;

import java.util.List;

/**
 * Turns the text of a ticket or confirmation into draft bookings.
 *
 * <p>Implemented today by {@link RuleBasedTicketParser}. The interface exists so the parsing step
 * can later be delegated to a language model without touching the import flow around it.
 */
public interface TicketParser {

    List<ParsedBooking> parse(String text);
}
