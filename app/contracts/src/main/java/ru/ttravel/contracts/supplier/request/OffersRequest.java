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
        Integer passengers
) {
}
