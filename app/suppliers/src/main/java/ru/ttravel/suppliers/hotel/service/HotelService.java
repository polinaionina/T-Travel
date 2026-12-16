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
import ru.ttravel.suppliers.sim.FaultSimulator;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class HotelService {

    private final HotelBookingRepository bookings;
    private final RoomAvailabilityRepository availability;
    private final HotelRepository hotels;
    private final RoomTypeRepository roomTypes;
    private final HotelReserveTx reserveTx;
    private final FaultSimulator faultSimulator;
    private static final Logger log = LoggerFactory.getLogger(HotelService.class);

    public HotelService(HotelBookingRepository bookings,
                        RoomAvailabilityRepository availability,
                        HotelRepository hotels,
                        RoomTypeRepository roomTypes,
                        HotelReserveTx reserveTx,
                        FaultSimulator faultSimulator) {
        this.bookings = bookings;
        this.availability = availability;
        this.hotels = hotels;
        this.roomTypes = roomTypes;
        this.reserveTx = reserveTx;
        this.faultSimulator = faultSimulator;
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

        log.debug("Hotel offers: cityId={}, checkIn={}, checkOut={}, found={}",
                cityId, checkIn, checkOut, offers.size());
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
        log.info("Hotel reserve: requestId={}, offerId={}", request.requestId(), request.offerId());

        ReserveResponse response;
        try {
            response = reserveTx.reserve(request);
        } catch (DataIntegrityViolationException e) {
            log.warn("Hotel reserve: concurrent duplicate, returning existing booking: requestId={}",
                    request.requestId());
            response = reserveTx.replay(request.requestId()).orElseThrow(() -> e);
        } catch (HotelReserveRollbackException e) {
            log.warn("Hotel reserve rolled back, nights are restored: requestId={}", request.requestId());
            response = new ReserveResponse(
                    SupplierOperationStatus.FAILED,
                    null,
                    null,
                    null,
                    null,
                    new SupplierError("OFFER_UNAVAILABLE", "No free rooms for some night"));
        }

        if (response.error() == null) {
            log.info("Hotel reserve done: requestId={}, bookingId={}, bookingStatus={}, price={}",
                    request.requestId(), response.externalBookingId(),
                    response.bookingStatus(), response.price());
        } else {
            log.warn("Hotel reserve rejected: requestId={}, code={}, message={}",
                    request.requestId(), response.error().code(), response.error().message());
        }
        return response;
    }

    @Transactional
    public ConfirmResponse confirm(ConfirmRequest request) {
        log.info("Hotel confirm: requestId={}, bookingId={}",
                request.requestId(), request.externalBookingId());

        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            log.warn("Hotel confirm: booking not found: bookingId={}", request.externalBookingId());
            return confirmFailed(request.externalBookingId(),
                    "BOOKING_NOT_FOUND",
                    "Booking not found: " + request.externalBookingId());
        }
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            log.warn("Hotel confirm: booking is cancelled: bookingId={}", booking.getId());
            return confirmFailed(request.externalBookingId(),
                    "INVALID_STATE",
                    "Booking is cancelled and cannot be confirmed");
        }

        var changedPrice = faultSimulator.getChangedPrice("hotel", booking.getTotalPrice());
        if (changedPrice.isPresent()) {
            log.info("Hotel confirm: simulated price change: bookingId={}, oldPrice={}, newPrice={}",
                    booking.getId(), booking.getTotalPrice(), changedPrice.get());
            return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                    String.valueOf(booking.getId()), changedPrice.get(), "RUB", null);
        }

        booking.confirm();
        log.info("Hotel confirm done: bookingId={}, status={}", booking.getId(), booking.getStatus());
        return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                String.valueOf(booking.getId()), null);
    }

    @Transactional
    public CancelResponse cancel(CancelRequest request) {
        log.info("Hotel cancel: requestId={}, bookingId={}",
                request.requestId(), request.externalBookingId());

        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            log.warn("Hotel cancel: booking not found: bookingId={}", request.externalBookingId());
            return new CancelResponse(
                    SupplierOperationStatus.FAILED,
                    SupplierBookingStatus.NOT_FOUND,
                    new SupplierError("BOOKING_NOT_FOUND",
                            "Booking not found: " + request.externalBookingId()));
        }
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            log.info("Hotel cancel: already cancelled, rooms are not released again: bookingId={}",
                    booking.getId());
            return new CancelResponse(SupplierOperationStatus.SUCCESS,
                    SupplierBookingStatus.CANCELLED, null);
        }

        Long typeId = booking.getRoomType().getId();
        var checkIn = booking.getCheckIn();
        var checkOut = booking.getCheckOut();

        booking.cancel();
        bookings.saveAndFlush(booking);
        availability.releaseRooms(typeId, checkIn, checkOut);
        log.info("Hotel cancel done: bookingId={}, roomTypeId={}, nights {}..{} released (check-out excluded)",
                booking.getId(), typeId, checkIn, checkOut);

        return new CancelResponse(SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.CANCELLED, null);
    }

    @Transactional(readOnly = true)
    public BookingStatusResponse status(BookingStatusRequest request) {
        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            log.info("Hotel status: booking not found: bookingId={}", request.externalBookingId());
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND,
                    request.externalBookingId(), null);
        }
        log.debug("Hotel status: bookingId={}, status={}", booking.getId(), booking.getStatus());
        return new BookingStatusResponse(
                SupplierBookingStatus.valueOf(booking.getStatus().name()),
                String.valueOf(booking.getId()),
                null);
    }

    @Transactional(readOnly = true)
    public BookingStatusResponse statusByRequestId(String requestId) {
        Booking booking = bookings.findByRequestId(requestId).orElse(null);
        if (booking == null) {
            log.info("Hotel status by requestId: booking not found: requestId={}", requestId);
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND, null, null);
        }
        log.debug("Hotel status by requestId: bookingId={}, status={}", booking.getId(), booking.getStatus());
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