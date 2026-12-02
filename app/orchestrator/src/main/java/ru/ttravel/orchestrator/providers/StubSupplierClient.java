package ru.ttravel.orchestrator.providers;

import java.util.UUID;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.BookingStatusRequest;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.BookingStatusResponse;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.contracts.supplier.response.ReserveResponse;

@Component
@Profile("stub-suppliers")
public class StubSupplierClient implements SupplierClient {

    @Override
    public ReserveResponse reserve(ReserveRequest request) {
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
    public ConfirmResponse confirm(ConfirmRequest request) {
        return new ConfirmResponse(
                SupplierOperationStatus.SUCCESS,
                request.externalBookingId(),
                null
        );
    }

    @Override
    public CancelResponse cancel(CancelRequest request) {
        return new CancelResponse(
                SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.CANCELLED,
                null
        );
    }

    @Override
    public BookingStatusResponse status(BookingStatusRequest request) {
        return new BookingStatusResponse(
                SupplierBookingStatus.RESERVED,
                request.externalBookingId(),
                null
        );
    }
}
