package ru.ttravel.suppliers.hotel.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.offer.HotelOffer;
import ru.ttravel.contracts.offer.OfferDto;
import ru.ttravel.contracts.offer.OfferResponse;
import ru.ttravel.contracts.offer.OfferType;
import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierError;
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
import ru.ttravel.suppliers.hotel.domain.Booking;
import ru.ttravel.suppliers.hotel.domain.Hotel;
import ru.ttravel.suppliers.hotel.domain.RoomAvailability;
import ru.ttravel.suppliers.hotel.domain.RoomType;
import ru.ttravel.suppliers.models.BookingStatus;
import ru.ttravel.suppliers.hotel.repository.HotelBookingRepository;
import ru.ttravel.suppliers.hotel.repository.HotelRepository;
import ru.ttravel.suppliers.hotel.repository.RoomAvailabilityRepository;
import ru.ttravel.suppliers.hotel.repository.RoomTypeRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
public class HotelService {

    private final HotelBookingRepository bookings;
    private final RoomAvailabilityRepository availability;
    private final HotelRepository hotels;
    private final RoomTypeRepository roomTypes;
    private final HotelReserveTx reserveTx;

    public HotelService(HotelBookingRepository bookings,
                        RoomAvailabilityRepository availability,
                        HotelRepository hotels,
                        RoomTypeRepository roomTypes,
                        HotelReserveTx reserveTx) {
        this.bookings = bookings;
        this.availability = availability;
        this.hotels = hotels;
        this.roomTypes = roomTypes;
        this.reserveTx = reserveTx;
    }

    @Transactional(readOnly = true)
    public OfferResponse offers(OffersRequest request) {
        Long cityId = parseLong(request.city());
        LocalDate checkIn = request.dateFrom();
        LocalDate checkOut = request.dateTo();

        if (cityId == null || checkIn == null || checkOut == null
                || !checkIn.isBefore(checkOut)) {
            return new OfferResponse(List.of());
        }

        List<Hotel> activeHotels = hotels.findByCityIdAndStatusTrue(cityId);
        List<OfferDto<?>> offers = new ArrayList<>();

        Integer passengers = request.passengers();

        for (Hotel hotel : activeHotels) {
            List<RoomType> types = roomTypes.findByHotelId(hotel.getId());
            for (RoomType type : types) {
                if (passengers != null && type.getCapacity() < passengers) {
                    continue;
                }
                List<RoomAvailability> nights = availability.findNights(
                        type.getId(), checkIn, checkOut
                );
                long nightsCount = ChronoUnit.DAYS.between(checkIn, checkOut);
                if (nights.size() != nightsCount) {
                    continue;
                }
                if (nights.stream().anyMatch(n -> n.getRoomsAvailable() <= 0)) {
                    continue;
                }

                long totalPrice = nights.stream()
                        .mapToLong(RoomAvailability::getPrice)
                        .sum();

                HotelOfferId offerId = new HotelOfferId(
                        type.getId(), checkIn, checkOut
                );

                HotelOffer details = new HotelOffer(
                        hotel.getName(),
                        hotel.getAddress(),
                        hotel.getStars() != null ? hotel.getStars().doubleValue() : null,
                        hotel.getStars(),
                        hotel.getImage(),
                        hotel.getGuestRating(),
                        hotel.getReviewCount(),
                        type.getName(),
                        type.getCapacity(),
                        checkIn,
                        checkOut,
                        "Завтрак",
                        List.of("Wi-Fi"),
                        "Бесплатная отмена за 48 часов"
                );

                offers.add(new OfferDto<>(
                        OfferType.HOTEL,
                        offerId.format(),
                        BigDecimal.valueOf(totalPrice).movePointLeft(2),
                        "RUB",
                        details
                ));
            }
        }

        return new OfferResponse(offers);
    }

    private Long parseLong(String value) {
        if (value == null) {
            return null;
        }
        try {
            return Long.valueOf(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    // no transaction here on purpose: the unique request_id conflict surfaces after the commit
    public ReserveResponse reserve(ReserveRequest request) {
        try {
            return reserveTx.reserve(request);
        } catch (DataIntegrityViolationException e) {
            return reserveTx.replay(request.requestId()).orElseThrow(() -> e);
        } catch (HotelReserveRollbackException e) {
            // транзакция резервирования откатилась: на часть ночей не хватило мест
            return new ReserveResponse(
                    SupplierOperationStatus.FAILED,
                    null,
                    null,
                    null,
                    null,
                    new SupplierError("OFFER_UNAVAILABLE", "No free rooms for some night"));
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