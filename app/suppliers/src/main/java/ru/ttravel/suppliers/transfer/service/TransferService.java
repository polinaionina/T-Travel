package ru.ttravel.suppliers.transfer.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.offer.OfferDto;
import ru.ttravel.contracts.offer.OfferResponse;
import ru.ttravel.contracts.offer.OfferType;
import ru.ttravel.contracts.offer.TransferOffer;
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
import ru.ttravel.suppliers.models.BookingStatus;
import ru.ttravel.suppliers.transfer.domain.Booking;
import ru.ttravel.suppliers.transfer.domain.TransferAvailability;
import ru.ttravel.suppliers.transfer.domain.TransferFare;
import ru.ttravel.suppliers.transfer.domain.TransferRoute;
import ru.ttravel.suppliers.sim.FaultSimulator;
import ru.ttravel.suppliers.transfer.repository.TransferAvailabilityRepository;
import ru.ttravel.suppliers.transfer.repository.TransferBookingRepository;
import ru.ttravel.suppliers.transfer.repository.TransferFareRepository;
import ru.ttravel.suppliers.transfer.repository.TransferRouteRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class TransferService {

    private final TransferBookingRepository bookings;
    private final TransferAvailabilityRepository availability;
    private final TransferRouteRepository routes;
    private final TransferFareRepository fares;
    private final TransferReserveTx reserveTx;
    private final FaultSimulator faultSimulator;
    private static final Logger log = LoggerFactory.getLogger(TransferService.class);

    public TransferService(TransferBookingRepository bookings,
                           TransferAvailabilityRepository availability,
                           TransferRouteRepository routes,
                           TransferFareRepository fares,
                           TransferReserveTx reserveTx,
                           FaultSimulator faultSimulator) {
        this.bookings = bookings;
        this.availability = availability;
        this.routes = routes;
        this.fares = fares;
        this.reserveTx = reserveTx;
        this.faultSimulator = faultSimulator;
    }

    @Transactional(readOnly = true)
    public OfferResponse offers(OffersRequest request) {
        if (request.dateFrom() == null || request.dateTo() == null
                || request.dateFrom().isAfter(request.dateTo())) {
            return new OfferResponse(List.of());
        }

        List<TransferRoute> matchingRoutes;
        if (request.city() != null && !request.city().isBlank()) {
            Long cityId = parseLong(request.city());
            if (cityId == null) {
                return new OfferResponse(List.of());
            }
            matchingRoutes = routes.findByCityId(cityId);
        } else if (request.from() != null && request.to() != null) {
            matchingRoutes = routes
                    .findByFromPointIgnoreCaseAndToPointIgnoreCase(
                            request.from(),
                            request.to()
                    );
        } else {
            return new OfferResponse(List.of());
        }

        if (matchingRoutes.isEmpty()) {
            return new OfferResponse(List.of());
        }

        List<TransferFare> matchingFares = fares.findByRouteIn(matchingRoutes);
        List<OfferDto<?>> offers = new ArrayList<>();

        for (TransferFare fare : matchingFares) {
            if (request.passengers() != null && fare.getCapacity() < request.passengers()) {
                continue;
            }

            List<TransferAvailability> available = availability.findAvailable(
                    fare.getId(),
                    request.dateFrom(),
                    request.dateTo()
            );

            TransferRoute route = fare.getRoute();

            for (TransferAvailability a : available) {
                LocalDateTime pickupDateTime = LocalDateTime.of(
                        a.getDate(),
                        LocalTime.NOON
                );
                OffsetDateTime pickupOffset = pickupDateTime.atOffset(ZoneOffset.UTC);
                OffsetDateTime arrivalOffset = pickupOffset.plusMinutes(route.getDurationMin());

                TransferOfferId offerId = new TransferOfferId(
                        fare.getId(),
                        pickupOffset
                );

                TransferOffer details = new TransferOffer(
                        fare.getVehicleClass(),
                        route.getCityId(),
                        route.getFromPoint(),
                        route.getToPoint(),
                        null,
                        null,
                        a.getDate(),
                        pickupOffset,
                        arrivalOffset,
                        route.getDurationMin(),
                        fare.getCapacity(),
                        "До четырёх чемоданов",
                        fare.getImage(),
                        fare.getGuestRating(),
                        fare.getReviewCount()
                );

                offers.add(new OfferDto<>(
                        OfferType.TRANSFER,
                        offerId.format(),
                        BigDecimal.valueOf(fare.getPrice()).movePointLeft(2),
                        "RUB",
                        details
                ));
            }
        }

        log.debug("Transfer offers: from={}, to={}, dateFrom={}, dateTo={}, found={}",
                request.from(), request.to(), request.dateFrom(), request.dateTo(), offers.size());
        return new OfferResponse(offers);
    }

    public ReserveResponse reserve(ReserveRequest request) {
        log.info("Transfer reserve: requestId={}, offerId={}", request.requestId(), request.offerId());

        ReserveResponse response;
        try {
            response = reserveTx.reserve(request);
        } catch (DataIntegrityViolationException e) {
            log.warn("Transfer reserve: concurrent duplicate, returning existing booking: requestId={}",
                    request.requestId());
            response = reserveTx.replay(request.requestId()).orElseThrow(() -> e);
        }

        if (response.error() == null) {
            log.info("Transfer reserve done: requestId={}, bookingId={}, bookingStatus={}, price={}",
                    request.requestId(), response.externalBookingId(),
                    response.bookingStatus(), response.price());
        } else {
            log.warn("Transfer reserve rejected: requestId={}, code={}, message={}",
                    request.requestId(), response.error().code(), response.error().message());
        }
        return response;
    }

    @Transactional
    public ConfirmResponse confirm(ConfirmRequest request) {
        log.info("Transfer confirm: requestId={}, bookingId={}",
                request.requestId(), request.externalBookingId());

        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            log.warn("Transfer confirm: booking not found: bookingId={}", request.externalBookingId());
            return confirmFailed(request.externalBookingId(), "BOOKING_NOT_FOUND",
                    "Booking not found: " + request.externalBookingId());
        }
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            log.warn("Transfer confirm: booking is cancelled: bookingId={}", booking.getId());
            return confirmFailed(request.externalBookingId(), "INVALID_STATE",
                    "Booking is cancelled and cannot be confirmed");
        }

        var changedPrice = faultSimulator.getChangedPrice("transfer", booking.getPrice());
        if (changedPrice.isPresent()) {
            log.info("Transfer confirm: simulated price change: bookingId={}, oldPrice={}, newPrice={}",
                    booking.getId(), booking.getPrice(), changedPrice.get());
            return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                    String.valueOf(booking.getId()), changedPrice.get(), "RUB", null);
        }

        booking.confirm();
        log.info("Transfer confirm done: bookingId={}, status={}", booking.getId(), booking.getStatus());
        return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                String.valueOf(booking.getId()), null);
    }

    @Transactional
    public CancelResponse cancel(CancelRequest request) {
        log.info("Transfer cancel: requestId={}, bookingId={}",
                request.requestId(), request.externalBookingId());

        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            log.warn("Transfer cancel: booking not found: bookingId={}", request.externalBookingId());
            return new CancelResponse(
                    SupplierOperationStatus.FAILED,
                    SupplierBookingStatus.NOT_FOUND,
                    new SupplierError("BOOKING_NOT_FOUND",
                            "Booking not found: " + request.externalBookingId()));
        }
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            // repeated cancellation: success, the vehicle is not released twice
            log.info("Transfer cancel: already cancelled, vehicle is not released again: bookingId={}",
                    booking.getId());
            return new CancelResponse(SupplierOperationStatus.SUCCESS,
                    SupplierBookingStatus.CANCELLED, null);
        }

        Long fareId = booking.getFare().getId();
        var date = booking.getPickupAt().toLocalDate();

        booking.cancel();
        bookings.saveAndFlush(booking);
        availability.releaseVehicle(fareId, date);
        log.info("Transfer cancel done: bookingId={}, fareId={}, date={}, vehicle released",
                booking.getId(), fareId, date);

        return new CancelResponse(SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.CANCELLED, null);
    }

    @Transactional(readOnly = true)
    public BookingStatusResponse status(BookingStatusRequest request) {
        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            log.info("Transfer status: booking not found: bookingId={}", request.externalBookingId());
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND,
                    request.externalBookingId(), null);
        }
        log.debug("Transfer status: bookingId={}, status={}", booking.getId(), booking.getStatus());
        return new BookingStatusResponse(
                SupplierBookingStatus.valueOf(booking.getStatus().name()),
                String.valueOf(booking.getId()),
                null);
    }

    @Transactional(readOnly = true)
    public BookingStatusResponse statusByRequestId(String requestId) {
        Booking booking = bookings.findByRequestId(requestId).orElse(null);
        if (booking == null) {
            log.info("Transfer status by requestId: booking not found: requestId={}", requestId);
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND, null, null);
        }
        log.debug("Transfer status by requestId: bookingId={}, status={}", booking.getId(), booking.getStatus());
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

    private ConfirmResponse confirmFailed(String externalBookingId, String code, String message) {
        return new ConfirmResponse(SupplierOperationStatus.FAILED, externalBookingId,
                new SupplierError(code, message));
    }
}