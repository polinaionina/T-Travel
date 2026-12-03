package ru.ttravel.suppliers.hotel.service;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public record HotelOfferId(Long roomTypeId, LocalDate checkIn, LocalDate checkOut) {

    private static final String PREFIX = "ht";

    public static HotelOfferId parse(String value) {
        if (value == null) {
            return null;
        }
<<<<<<< HEAD
        String[] p = value.split("_", -1);
=======
        String[] p = value.split("_");
>>>>>>> 30e8173 (fix hotel and add hotel service and controller)
        if (p.length != 4 || !PREFIX.equals(p[0])) {
            return null;
        }
        try {
            return new HotelOfferId(Long.valueOf(p[1]), LocalDate.parse(p[2]), LocalDate.parse(p[3]));
        } catch (NumberFormatException | DateTimeParseException e) {
            return null;
        }
    }

    public String format() {
        return PREFIX + "_" + roomTypeId + "_" + checkIn + "_" + checkOut;
    }
}