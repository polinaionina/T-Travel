package ru.ttravel.orchestrator.providers;

import java.util.List;
import java.util.UUID;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import ru.ttravel.contracts.offer.OfferResponse;
import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.BookingStatusRequest;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.request.OffersRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.BookingStatusResponse;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.contracts.supplier.response.ReserveResponse;

@Component
@Profile("stub-suppliers")
public class StubSupplierClient implements SupplierClient {

    @Override
    public OfferResponse offers(OffersRequest request) {
        return new OfferResponse(List.of());
    }

    @Override
    public ReserveResponse reserve(String componentType, ReserveRequest request) {
        return new ReserveResponse(
                SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.RESERVED,
                UUID.randomUUID().toString(),
                100000L,
                "RUB",
                null
        );
    }

    @Override
    public ConfirmResponse confirm(String componentType, ConfirmRequest request) {
        return new ConfirmResponse(
                SupplierOperationStatus.SUCCESS,
                request.externalBookingId(),
                null
        );
    }

    @Override
    public CancelResponse cancel(String componentType, CancelRequest request) {
        return new CancelResponse(
                SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.CANCELLED,
                null
        );
    }

    @Override
    public BookingStatusResponse status(String componentType, BookingStatusRequest request) {
        return new BookingStatusResponse(
                SupplierBookingStatus.RESERVED,
                request.externalBookingId(),
                null
        );
    }

    @Override
    public BookingStatusResponse statusByRequestId(String componentType, String requestId) {
        return new BookingStatusResponse(
                SupplierBookingStatus.RESERVED,
                UUID.randomUUID().toString(),
                null
        );
    }
}
