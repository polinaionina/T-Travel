package ru.ttravel.contracts.supplier.response;

import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierError;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;

/* Ответ на резервирование. */
public record ReserveResponse(
        SupplierOperationStatus operationStatus,
        SupplierBookingStatus bookingStatus,
        String externalBookingId,
        Long price,
        String currency,
        SupplierError error
) {
}