package ru.ttravel.suppliers.insurance.service;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public record InsuranceOfferId(Long programId, Long coverageAmount, String activity,
                               LocalDate start, LocalDate end, List<String> options,
                               Integer passengers) {

    private static final String PREFIX = "ins";

    public static InsuranceOfferId parse(String value) {
        if (value == null) {
            return null;
        }
        String[] p = value.split("_", -1);
        if (p.length != 8 || !PREFIX.equals(p[0]) || p[3].isBlank()) {
            return null;
        }
        try {
            List<String> options = "-".equals(p[6])
                    ? List.of()
                    : new ArrayList<>(Arrays.asList(p[6].split("\\+")));
            if (options.stream().anyMatch(String::isBlank)) {
                return null;
            }
            int passengers = p[7].isBlank() ? 1 : Integer.parseInt(p[7]);
            return new InsuranceOfferId(Long.valueOf(p[1]), Long.valueOf(p[2]), p[3],
                    LocalDate.parse(p[4]), LocalDate.parse(p[5]), options, passengers);
        } catch (NumberFormatException | DateTimeParseException e) {
            return null;
        }
    }

    public String format() {
        String opts = options.isEmpty() ? "-" : String.join("+", options.stream().sorted().toList());
        String pass = passengers == null ? "1" : String.valueOf(passengers);
        return String.join("_", PREFIX, String.valueOf(programId), String.valueOf(coverageAmount),
                activity, start.toString(), end.toString(), opts, pass);
    }
}
