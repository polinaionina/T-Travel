package ru.ttravel.suppliers.transfer.service;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierError;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.suppliers.models.BookingStatus;
import ru.ttravel.suppliers.transfer.domain.Booking;
import ru.ttravel.suppliers.transfer.domain.TransferFare;
import ru.ttravel.suppliers.transfer.repository.TransferAvailabilityRepository;
import ru.ttravel.suppliers.transfer.repository.TransferBookingRepository;
import ru.ttravel.suppliers.transfer.repository.TransferFareRepository;

@Component
public class TransferReserveTx {

    private static final String CURRENCY = "RUB";

    private final TransferFareRepository fares;
    private final TransferAvailabilityRepository availability;
    private final TransferBookingRepository bookings;

    public TransferReserveTx(TransferFareRepository fares,
                             TransferAvailabilityRepository availability,
                             TransferBookingRepository bookings) {
        this.fares = fares;
        this.availability = availability;
        this.bookings = bookings;
    }

    @Transactional
    public ReserveResponse reserve(ReserveRequest request) {
        if (request == null || request.requestId() == null || request.requestId().isBlank()
                || request.offerId() == null) {
            return failed("INVALID_REQUEST", "requestId and offerId are required");
        }

        Booking existing = bookings.findByRequestId(request.requestId()).orElse(null);
        if (existing != null) {
            return replayOf(existing);
        }

        TransferOfferId offer = TransferOfferId.parse(request.offerId());
        if (offer == null) {
            return failed("INVALID_REQUEST", "Invalid offerId: " + request.offerId());
        }
        if (offer.pickupAt().isBefore(OffsetDateTime.now(ZoneOffset.UTC))) {
            return failed("OFFER_UNAVAILABLE", "Pickup time is in the past");
        }

        TransferFare fare = fares.findById(offer.fareId()).orElse(null);
        if (fare == null) {
            return failed("OFFER_UNAVAILABLE", "Offer not found: " + offer.fareId());
        }

        int passengers = request.passengers() != null && request.passengers() > 0
                ? request.passengers()
                : 1;

        if (fare.getCapacity() < passengers) {
            return failed("OFFER_UNAVAILABLE",
                    "Vehicle capacity " + fare.getCapacity() + " is less than passengers " + passengers);
        }

        if (availability.takeVehicle(offer.fareId(), offer.pickupAt().toLocalDate()) == 0) {
            return failed("OFFER_UNAVAILABLE", "No free vehicles for this date");
        }

        // takeVehicle clears the persistence context, so take a fresh reference
        TransferFare managedFare = fares.getReferenceById(offer.fareId());
        Booking booking = bookings.saveAndFlush(new Booking(
                managedFare, offer.pickupAt(), request.requestId(),
                BookingStatus.RESERVED, managedFare.getPrice(), passengers));

        return new ReserveResponse(
                SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.RESERVED,
                String.valueOf(booking.getId()),
                booking.getPrice(),
                CURRENCY,
                null);
    }

    @Transactional(readOnly = true)
    public Optional<ReserveResponse> replay(String requestId) {
        return bookings.findByRequestId(requestId).map(this::replayOf);
    }

    private ReserveResponse replayOf(Booking booking) {
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            return new ReserveResponse(
                    SupplierOperationStatus.FAILED,
                    SupplierBookingStatus.CANCELLED,
                    String.valueOf(booking.getId()),
                    null,
                    null,
                    new SupplierError("INVALID_STATE",
                            "Booking for this requestId was already cancelled"));
        }
        return new ReserveResponse(
                SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.valueOf(booking.getStatus().name()),
                String.valueOf(booking.getId()),
                booking.getPrice(),
                CURRENCY,
                null);
    }

    private ReserveResponse failed(String code, String message) {
        return new ReserveResponse(SupplierOperationStatus.FAILED, null, null, null, null,
                new SupplierError(code, message));
    }
}