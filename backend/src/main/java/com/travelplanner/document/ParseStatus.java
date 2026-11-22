package com.travelplanner.document;

public enum ParseStatus {
    PENDING,
    /** The parser was confident; the drafts can be accepted as they are. */
    PARSED,
    /** Something was found but the user should check it before filing it. */
    NEEDS_REVIEW,
    FAILED
}
