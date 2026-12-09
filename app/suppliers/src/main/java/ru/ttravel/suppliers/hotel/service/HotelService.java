package ru.ttravel.suppliers.hotel.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierError;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.BookingStatusRequest;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.BookingStatusResponse;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.suppliers.hotel.domain.Booking;
import ru.ttravel.suppliers.models.BookingStatus;
import ru.ttravel.suppliers.hotel.repository.HotelBookingRepository;
import ru.ttravel.suppliers.hotel.repository.RoomAvailabilityRepository;

@Service
public class HotelService {

    private final HotelBookingRepository bookings;
    private final RoomAvailabilityRepository availability;
    private final HotelReserveTx reserveTx;

    public HotelService(HotelBookingRepository bookings,
                        RoomAvailabilityRepository availability,
                        HotelReserveTx reserveTx) {
        this.bookings = bookings;
        this.availability = availability;
        this.reserveTx = reserveTx;
    }

    // no transaction here on purpose: the unique request_id conflict surfaces after the commit
    public ReserveResponse reserve(ReserveRequest request) {
        try {
            return reserveTx.reserve(request);
        } catch (DataIntegrityViolationException e) {
            return reserveTx.replay(request.requestId()).orElseThrow(() -> e);
        }
    }

    @Transactional
    public ConfirmResponse confirm(ConfirmRequest request) {
        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            return confirmFailed(request.externalBookingId(),
                    "BOOKING_NOT_FOUND",
                    "Booking not found: " + request.externalBookingId());
        }
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            return confirmFailed(request.externalBookingId(),
                    "INVALID_STATE",
                    "Booking is cancelled and cannot be confirmed");
        }

        booking.confirm();
        return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                String.valueOf(booking.getId()), null);
    }

    @Transactional
    public CancelResponse cancel(CancelRequest request) {
        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            return new CancelResponse(
                    SupplierOperationStatus.FAILED,
                    SupplierBookingStatus.NOT_FOUND,
                    new SupplierError("BOOKING_NOT_FOUND",
                            "Booking not found: " + request.externalBookingId()));
        }
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            // repeated cancellation: success, rooms are not released twice
            return new CancelResponse(SupplierOperationStatus.SUCCESS,
                    SupplierBookingStatus.CANCELLED, null);
        }

        Long typeId = booking.getRoomType().getId();
        var checkIn = booking.getCheckIn();
        var checkOut = booking.getCheckOut();

        booking.cancel();
        bookings.saveAndFlush(booking);
        availability.releaseRooms(typeId, checkIn, checkOut);

        return new CancelResponse(SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.CANCELLED, null);
    }

    @Transactional(readOnly = true)
    public BookingStatusResponse status(BookingStatusRequest request) {
        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            // NOT_FOUND is a normal answer, not an error: error stays null
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND,
                    request.externalBookingId(), null);
        }
        return new BookingStatusResponse(
                SupplierBookingStatus.valueOf(booking.getStatus().name()),
                String.valueOf(booking.getId()),
                null);
    }

    private Booking find(String externalBookingId) {
        if (externalBookingId == null) {
            return null;
        }
        try {
            return bookings.findById(Long.valueOf(externalBookingId)).orElse(null);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private ConfirmResponse confirmFailed(String externalBookingId, String code, String message) {
        return new ConfirmResponse(SupplierOperationStatus.FAILED, externalBookingId,
                new SupplierError(code, message));
    }
}