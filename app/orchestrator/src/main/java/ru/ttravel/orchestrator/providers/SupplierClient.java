package ru.ttravel.orchestrator.providers;

import ru.ttravel.contracts.offer.OfferResponse;
import ru.ttravel.contracts.supplier.request.BookingStatusRequest;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.request.OffersRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.BookingStatusResponse;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.contracts.supplier.response.ReserveResponse;

public interface SupplierClient {

    OfferResponse offers(OffersRequest request);

    ReserveResponse reserve(String componentType, ReserveRequest request);

    ConfirmResponse confirm(String componentType, ConfirmRequest request);

    CancelResponse cancel(String componentType, CancelRequest request);

    BookingStatusResponse status(String componentType, BookingStatusRequest request);

    BookingStatusResponse statusByRequestId(String componentType, String requestId);
}
