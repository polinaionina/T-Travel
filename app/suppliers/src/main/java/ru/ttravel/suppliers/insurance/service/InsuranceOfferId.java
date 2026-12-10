package ru.ttravel.suppliers.insurance.service;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public record InsuranceOfferId(Long programId, LocalDate startDate, LocalDate endDate, Integer passengers) {

    private static final String PREFIX = "in";

    public static InsuranceOfferId parse(String value) {
        if (value == null) {
            return null;
        }
        String[] p = value.split("_", -1);
        if (p.length < 4 || !PREFIX.equals(p[0])) {
            return null;
        }
        try {
            Long programId = Long.valueOf(p[1]);
            LocalDate startDate = LocalDate.parse(p[2]);
            LocalDate endDate = LocalDate.parse(p[3]);
            Integer passengers = p.length >= 5 ? Integer.valueOf(p[4]) : 1;
            return new InsuranceOfferId(programId, startDate, endDate, passengers);
        } catch (NumberFormatException | DateTimeParseException e) {
            return null;
        }
    }

    public String format() {
        return PREFIX + "_" + programId + "_" + startDate + "_" + endDate + "_" + passengers;
    }
}
