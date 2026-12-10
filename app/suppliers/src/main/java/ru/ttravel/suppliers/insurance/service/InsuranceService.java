package ru.ttravel.suppliers.insurance.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.ttravel.contracts.offer.InsuranceOffer;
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
import ru.ttravel.suppliers.insurance.domain.InsuranceProgram;
import ru.ttravel.suppliers.insurance.domain.Policy;
import ru.ttravel.suppliers.insurance.repository.InsuranceProgramRepository;
import ru.ttravel.suppliers.insurance.repository.PolicyRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
public class InsuranceService {

    private static final String CURRENCY = "RUB";

    private final InsuranceProgramRepository programs;
    private final PolicyRepository policies;
    private final InsuranceReserveTx reserveTx;

    public InsuranceService(InsuranceProgramRepository programs,
                            PolicyRepository policies,
                            InsuranceReserveTx reserveTx) {
        this.programs = programs;
        this.policies = policies;
        this.reserveTx = reserveTx;
    }

    @Transactional(readOnly = true)
    public OfferResponse offers(OffersRequest request) {
        LocalDate startDate = request.dateFrom();
        LocalDate endDate = request.dateTo();
        if (startDate == null || endDate == null || !startDate.isBefore(endDate)) {
            return new OfferResponse(List.of());
        }
        if (startDate.isBefore(LocalDate.now())) {
            return new OfferResponse(List.of());
        }

        int passengers = request.passengers() != null ? request.passengers() : 1;
        long days = ChronoUnit.DAYS.between(startDate, endDate);

        List<InsuranceProgram> activePrograms = programs.findAll().stream()
                .filter(p -> Boolean.TRUE.equals(p.getActive()))
                .toList();

        List<OfferDto<?>> offers = new ArrayList<>();
        for (InsuranceProgram program : activePrograms) {
            long totalPrice = program.getDailyRate() * days * passengers;

            InsuranceOffer details = new InsuranceOffer(
                    program.getName(),
                    BigDecimal.valueOf(program.getCoverageAmount()).movePointLeft(2),
                    program.getCurrency(),
                    coveredRisks(program),
                    startDate,
                    endDate,
                    "Действует в пределах поездки"
            );

            offers.add(new OfferDto<>(
                    OfferType.INSURANCE,
                    new InsuranceOfferId(program.getId(), startDate, endDate, passengers).format(),
                    BigDecimal.valueOf(totalPrice).movePointLeft(2),
                    CURRENCY,
                    details
            ));
        }

        return new OfferResponse(offers);
    }

    public ReserveResponse reserve(ReserveRequest request) {
        try {
            return reserveTx.reserve(request);
        } catch (DataIntegrityViolationException e) {
            return reserveTx.replay(request.requestId()).orElseThrow(() -> e);
        }
    }

    @Transactional
    public ConfirmResponse confirm(ConfirmRequest request) {
        Policy policy = find(request.externalBookingId());
        if (policy == null) {
            return confirmFailed(request.externalBookingId(),
                    "BOOKING_NOT_FOUND",
                    "Policy not found: " + request.externalBookingId());
        }
        if ("CANCELLED".equals(policy.getStatus())) {
            return confirmFailed(request.externalBookingId(),
                    "INVALID_STATE",
                    "Policy is cancelled and cannot be confirmed");
        }
        return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                String.valueOf(policy.getId()), null);
    }

    @Transactional
    public CancelResponse cancel(CancelRequest request) {
        Policy policy = find(request.externalBookingId());
        if (policy == null) {
            return new CancelResponse(
                    SupplierOperationStatus.FAILED,
                    SupplierBookingStatus.NOT_FOUND,
                    new SupplierError("BOOKING_NOT_FOUND",
                            "Policy not found: " + request.externalBookingId()));
        }
        if ("CANCELLED".equals(policy.getStatus())) {
            return new CancelResponse(SupplierOperationStatus.SUCCESS,
                    SupplierBookingStatus.CANCELLED, null);
        }

        policy.cancel(policy.getTotalPrice());
        policies.saveAndFlush(policy);

        return new CancelResponse(SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.CANCELLED, null);
    }

    @Transactional(readOnly = true)
    public BookingStatusResponse status(BookingStatusRequest request) {
        Policy policy = find(request.externalBookingId());
        if (policy == null) {
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND,
                    request.externalBookingId(), null);
        }
        SupplierBookingStatus status = "CANCELLED".equals(policy.getStatus())
                ? SupplierBookingStatus.CANCELLED
                : SupplierBookingStatus.RESERVED;
        return new BookingStatusResponse(status, String.valueOf(policy.getId()), null);
    }

    private Policy find(String externalBookingId) {
        if (externalBookingId == null) {
            return null;
        }
        try {
            return policies.findById(Long.valueOf(externalBookingId)).orElse(null);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private ConfirmResponse confirmFailed(String externalBookingId, String code, String message) {
        return new ConfirmResponse(SupplierOperationStatus.FAILED, externalBookingId,
                new SupplierError(code, message));
    }

    private List<String> coveredRisks(InsuranceProgram program) {
        List<String> risks = new ArrayList<>();
        risks.add("Неотложная медицинская помощь");
        if (program.getOptions() != null && program.getOptions().contains("baggage")) {
            risks.add("Потеря багажа");
        }
        if (program.getOptions() != null && program.getOptions().contains("tripCancellation")) {
            risks.add("Отмена поездки");
        }
        if (program.getOptions() != null && program.getOptions().contains("sports")) {
            risks.add("Спортивные мероприятия");
        }
        return risks;
    }
}
