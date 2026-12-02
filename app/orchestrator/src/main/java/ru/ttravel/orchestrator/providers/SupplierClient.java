package ru.ttravel.orchestrator.providers;

import ru.ttravel.contracts.supplier.request.BookingStatusRequest;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.BookingStatusResponse;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.contracts.supplier.response.ReserveResponse;

public interface SupplierClient {

    ReserveResponse reserve(ReserveRequest request);

    ConfirmResponse confirm(ConfirmRequest request);

    CancelResponse cancel(CancelRequest request);

    BookingStatusResponse status(BookingStatusRequest request);
}
