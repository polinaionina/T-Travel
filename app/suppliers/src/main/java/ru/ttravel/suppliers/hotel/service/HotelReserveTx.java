package ru.ttravel.suppliers.hotel.service;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.interceptor.TransactionAspectSupport;

import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierError;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.suppliers.hotel.domain.Booking;
import ru.ttravel.suppliers.models.BookingStatus;
import ru.ttravel.suppliers.hotel.domain.RoomAvailability;
import ru.ttravel.suppliers.hotel.domain.RoomType;
import ru.ttravel.suppliers.hotel.repository.HotelBookingRepository;
import ru.ttravel.suppliers.hotel.repository.RoomAvailabilityRepository;
import ru.ttravel.suppliers.hotel.repository.RoomTypeRepository;

@Component
public class HotelReserveTx {

    private static final String CURRENCY = "RUB";

    private final RoomTypeRepository roomTypes;
    private final RoomAvailabilityRepository availability;
    private final HotelBookingRepository bookings;

    public HotelReserveTx(RoomTypeRepository roomTypes,
                          RoomAvailabilityRepository availability,
                          HotelBookingRepository bookings) {
        this.roomTypes = roomTypes;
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

        HotelOfferId offer = HotelOfferId.parse(request.offerId());
        if (offer == null || !offer.checkIn().isBefore(offer.checkOut())) {
            return failed("INVALID_REQUEST", "Invalid offerId: " + request.offerId());
        }
        if (offer.checkIn().isBefore(LocalDate.now(ZoneOffset.UTC))) {
            return failed("OFFER_UNAVAILABLE", "Check-in date is in the past");
        }

        RoomType type = roomTypes.findById(offer.roomTypeId()).orElse(null);
        if (type == null || !Boolean.TRUE.equals(type.getHotel().getStatus())) {
            return failed("OFFER_UNAVAILABLE", "Room type is not on sale");
        }

        long nightsCount = ChronoUnit.DAYS.between(offer.checkIn(), offer.checkOut());
        List<RoomAvailability> nights =
                availability.findNights(type.getId(), offer.checkIn(), offer.checkOut());
        if (nights.size() != nightsCount) {
            return failed("OFFER_UNAVAILABLE", "No availability data for these dates");
        }
        long totalPrice = nights.stream().mapToLong(RoomAvailability::getPrice).sum();

        int taken = availability.takeRooms(type.getId(), offer.checkIn(), offer.checkOut());
        if (taken != nightsCount) {
            // some night was sold out: undo the nights already decreased
            TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return failed("OFFER_UNAVAILABLE", "No free rooms for some night");
        }

        // takeRooms clears the persistence context, so take a fresh reference
        RoomType managedType = roomTypes.getReferenceById(offer.roomTypeId());
        Booking booking = bookings.saveAndFlush(new Booking(
                managedType, offer.checkIn(), offer.checkOut(), 1,
                request.requestId(), BookingStatus.RESERVED, totalPrice));

        return new ReserveResponse(
                SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.RESERVED,
                String.valueOf(booking.getId()),
                totalPrice,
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
                booking.getTotalPrice(),
                CURRENCY,
                null);
    }

    private ReserveResponse failed(String code, String message) {
        return new ReserveResponse(
                SupplierOperationStatus.FAILED,
                null,
                null,
                null,
                null,
                new SupplierError(code, message));
    }
}