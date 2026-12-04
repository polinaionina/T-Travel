package ru.ttravel.contracts.supplier.response;

import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierError;

/* Ответ на запрос текущего состояния бронирования. */
public record BookingStatusResponse(
        SupplierBookingStatus status,
        String externalBookingId,
        SupplierError error
) {
}