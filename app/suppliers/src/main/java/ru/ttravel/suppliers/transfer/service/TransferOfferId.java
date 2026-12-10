package ru.ttravel.suppliers.transfer.service;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;

public record TransferOfferId(Long fareId, OffsetDateTime pickupAt) {

    private static final String PREFIX = "tr";

    public static TransferOfferId parse(String value) {
        if (value == null) {
            return null;
        }
        String[] p = value.split("_");
        if (p.length != 3 || !PREFIX.equals(p[0])) {
            return null;
        }
        try {
            return new TransferOfferId(Long.valueOf(p[1]),
                    Instant.parse(p[2]).atOffset(ZoneOffset.UTC));
        } catch (NumberFormatException | DateTimeParseException e) {
            return null;
        }
    }

    public String format() {
        return PREFIX + "_" + fareId + "_" + pickupAt.toInstant();
    }
}