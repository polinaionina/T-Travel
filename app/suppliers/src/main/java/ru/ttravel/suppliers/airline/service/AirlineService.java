package ru.ttravel.suppliers.airline.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.offer.FlightOffer;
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
import ru.ttravel.suppliers.airline.domain.Booking;
import ru.ttravel.suppliers.airline.domain.Flight;
import ru.ttravel.suppliers.airline.domain.FlightFare;
import ru.ttravel.suppliers.models.BookingStatus;
import ru.ttravel.suppliers.airline.repository.AirlineBookingRepository;
import ru.ttravel.suppliers.airline.repository.FlightFareRepository;
import ru.ttravel.suppliers.sim.FaultSimulator;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class AirlineService {
    
    private final FlightFareRepository fares;
    private final AirlineBookingRepository bookings;
    private final AirlineReserveTx reserveTx;
    private final FaultSimulator faultSimulator;
    private static final Logger log = LoggerFactory.getLogger(AirlineService.class);

    public AirlineService(FlightFareRepository fares,
                          AirlineBookingRepository bookings,
                          AirlineReserveTx reserveTx,
                          FaultSimulator faultSimulator) {
        this.fares = fares;
        this.bookings = bookings;
        this.reserveTx = reserveTx;
        this.faultSimulator = faultSimulator;
    }

    // ---------- offers (OffersRequest / OfferResponse are provisional) ----------

    @Transactional(readOnly = true)
    public OfferResponse offers(OffersRequest request) {
        LocalDate dateFrom = request.dateFrom();
        LocalDate dateTo = request.dateTo();
        if (dateFrom == null || dateTo == null || dateFrom.isAfter(dateTo)) {
            return new OfferResponse(List.of());
        }

        OffsetDateTime from = dateFrom.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime to = dateTo.plusDays(1).atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (from.isBefore(now)) {
            from = now;
        }
        if (!to.isAfter(from)) {
            return new OfferResponse(List.of());
        }

        List<FlightFare> found = fares.searchAvailable(
                request.from(),
                request.to(),
                from,
                to
        );

        List<OfferDto<?>> offers = new java.util.ArrayList<>();
        for (FlightFare fare : found) {
            offers.add(toOffer(fare));
        }
        log.debug("Airline offers: from={}, to={}, dateFrom={}, dateTo={}, found={}",
                request.from(), request.to(), dateFrom, dateTo, offers.size());
        return new OfferResponse(offers);
    }

    private OfferDto<?> toOffer(FlightFare fare) {
        Flight f = fare.getFlight();
        BigDecimal price = BigDecimal.valueOf(fare.getPrice()).movePointLeft(2);

        FlightOffer details = new FlightOffer(
                f.getDepartureAirport().getCode(),
                f.getArrivalAirport().getCode(),
                f.getScheduledDeparture().toLocalDateTime(),
                f.getScheduledArrival().toLocalDateTime(),
                "Aeroflot",
                f.getFlightNo(),
                fare.getFareClass(),
                "23 kg",
                "10 kg",
                "Возврат со сбором"
        );

        return new OfferDto<>(OfferType.FLIGHT, String.valueOf(fare.getId()), price, "RUB", details);
    }

    // ---------- reserve (no transaction here on purpose) ----------

    public ReserveResponse reserve(ReserveRequest request) {
        log.info("Airline reserve: requestId={}, offerId={}", request.requestId(), request.offerId());

        ReserveResponse response;
        try {
            response = reserveTx.reserve(request);
        } catch (DataIntegrityViolationException e) {
            log.warn("Airline reserve: concurrent duplicate, returning existing booking: requestId={}",
                    request.requestId());
            response = reserveTx.replay(request.requestId()).orElseThrow(() -> e);
        }

        if (response.error() == null) {
            log.info("Airline reserve done: requestId={}, bookingId={}, bookingStatus={}, price={}",
                    request.requestId(), response.externalBookingId(),
                    response.bookingStatus(), response.price());
        } else {
            log.warn("Airline reserve rejected: requestId={}, code={}, message={}",
                    request.requestId(), response.error().code(), response.error().message());
        }
        return response;
    }

    // ---------- confirm ----------

    @Transactional
    public ConfirmResponse confirm(ConfirmRequest request) {
        log.info("Airline confirm: requestId={}, bookingId={}",
                request.requestId(), request.externalBookingId());

        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            log.warn("Airline confirm: booking not found: bookingId={}", request.externalBookingId());
            return confirmFailed(request.externalBookingId(),
                    "BOOKING_NOT_FOUND",
                    "Booking not found: " + request.externalBookingId());
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            log.warn("Airline confirm: booking is cancelled: bookingId={}", booking.getId());
            return confirmFailed(request.externalBookingId(),
                    "INVALID_STATE",
                    "Booking is cancelled and cannot be confirmed");
        }

        var changedPrice = faultSimulator.getChangedPrice("airline", booking.getPrice());
        if (changedPrice.isPresent()) {
            log.info("Airline confirm: simulated price change: bookingId={}, oldPrice={}, newPrice={}",
                    booking.getId(), booking.getPrice(), changedPrice.get());
            return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                    String.valueOf(booking.getId()), changedPrice.get(), "RUB", null);
        }

        booking.confirm();
        log.info("Airline confirm done: bookingId={}, status={}", booking.getId(), booking.getStatus());
        return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                String.valueOf(booking.getId()), null);
    }

    // ---------- cancel ----------

    @Transactional
    public CancelResponse cancel(CancelRequest request) {
        log.info("Airline cancel: requestId={}, bookingId={}",
                request.requestId(), request.externalBookingId());

        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            log.warn("Airline cancel: booking not found: bookingId={}", request.externalBookingId());
            return new CancelResponse(
                    SupplierOperationStatus.FAILED,
                    SupplierBookingStatus.NOT_FOUND,
                    new SupplierError("BOOKING_NOT_FOUND",
                            "Booking not found: " + request.externalBookingId()));
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            log.info("Airline cancel: already cancelled, seat is not released again: bookingId={}",
                    booking.getId());
            return new CancelResponse(SupplierOperationStatus.SUCCESS,
                    SupplierBookingStatus.CANCELLED, null);
        }

        Long fareId = booking.getFare().getId();
        int passengers = booking.getPassengers() != null ? booking.getPassengers() : 1;
        booking.cancel();
        bookings.saveAndFlush(booking);
        fares.releaseSeats(fareId, passengers);
        log.info("Airline cancel done: bookingId={}, fareId={}, seat released", booking.getId(), fareId);

        return new CancelResponse(SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.CANCELLED, null);
    }

    // ---------- status ----------

    @Transactional(readOnly = true)
    public BookingStatusResponse status(BookingStatusRequest request) {
        Booking booking = find(request.externalBookingId());
        if (booking == null) {
            log.info("Airline status: booking not found: bookingId={}", request.externalBookingId());
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND,
                    request.externalBookingId(), null);
        }
        log.debug("Airline status: bookingId={}, status={}", booking.getId(), booking.getStatus());
        return new BookingStatusResponse(
                SupplierBookingStatus.valueOf(booking.getStatus().name()),
                String.valueOf(booking.getId()),
                null);
    }

    @Transactional(readOnly = true)
    public BookingStatusResponse statusByRequestId(String requestId) {
        Booking booking = bookings.findByRequestId(requestId).orElse(null);
        if (booking == null) {
            log.info("Airline status by requestId: booking not found: requestId={}", requestId);
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND, null, null);
        }
        log.debug("Airline status by requestId: bookingId={}, status={}", booking.getId(), booking.getStatus());
        return new BookingStatusResponse(
                SupplierBookingStatus.valueOf(booking.getStatus().name()),
                String.valueOf(booking.getId()),
                null);
    }

    // ---------- helpers ----------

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

    // private OfferResponse toOffer(FlightFare fare) {
    //     Flight f = fare.getFlight();
    //     Map<String, Object> details = new LinkedHashMap<>();
    //     details.put("flightNo", f.getFlightNo());
    //     details.put("fromAirport", f.getDepartureAirport().getCode());
    //     details.put("toAirport", f.getArrivalAirport().getCode());
    //     details.put("fromCityId", f.getDepartureAirport().getCityId());
    //     details.put("toCityId", f.getArrivalAirport().getCityId());
    //     details.put("departure", f.getScheduledDeparture().toInstant().toString());
    //     details.put("arrival", f.getScheduledArrival().toInstant().toString());
    //     details.put("fareClass", fare.getFareClass());
    //     details.put("seatsAvailable", fare.getSeatsAvailable());
    //     return new OfferResponse(String.valueOf(fare.getId()), "FLIGHT",
    //             fare.getPrice(), CURRENCY, details);
    // }
}