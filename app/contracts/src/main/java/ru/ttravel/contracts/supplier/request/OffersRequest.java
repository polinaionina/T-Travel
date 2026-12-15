package ru.ttravel.contracts.supplier.request;

import java.time.LocalDate;

/**
 * Запрос списка предложений у имитатора поставщика.
 * Набор заполненных полей зависит от типа предложения.
 */
public record OffersRequest(
        String type,
        String from,
        String to,
        String city,
        LocalDate dateFrom,
        LocalDate dateTo,
        Integer passengers,
        String activityCode,
        java.util.List<String> optionCodes
) {
    public OffersRequest(String type, String from, String to, String city,
                         LocalDate dateFrom, LocalDate dateTo, Integer passengers) {
        this(type, from, to, city, dateFrom, dateTo, passengers, null, null);
    }
}
