package ru.ttravel.suppliers.insurance.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierError;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.suppliers.insurance.domain.AgeBand;
import ru.ttravel.suppliers.insurance.domain.InsuranceProgram;
import ru.ttravel.suppliers.insurance.domain.Policy;
import ru.ttravel.suppliers.insurance.repository.AgeBandRepository;
import ru.ttravel.suppliers.insurance.repository.InsuranceProgramRepository;
import ru.ttravel.suppliers.insurance.repository.PolicyRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

@Component
public class InsuranceReserveTx {

    private static final String CURRENCY = "RUB";
    private static final int DEFAULT_AGE = 30;

    private final InsuranceProgramRepository programs;
    private final AgeBandRepository ageBands;
    private final PolicyRepository policies;

    public InsuranceReserveTx(InsuranceProgramRepository programs,
                              AgeBandRepository ageBands,
                              PolicyRepository policies) {
        this.programs = programs;
        this.ageBands = ageBands;
        this.policies = policies;
    }

    @Transactional
    public ReserveResponse reserve(ReserveRequest request) {
        if (request == null || request.requestId() == null || request.requestId().isBlank()
                || request.offerId() == null) {
            return failed("INVALID_REQUEST", "requestId and offerId are required");
        }

        Policy existing = policies.findByRequestId(request.requestId()).orElse(null);
        if (existing != null) {
            return replayOf(existing);
        }

        InsuranceOfferId offer = InsuranceOfferId.parse(request.offerId());
        if (offer == null || offer.startDate() == null || offer.endDate() == null
                || !offer.startDate().isBefore(offer.endDate())) {
            return failed("INVALID_REQUEST", "Invalid offerId: " + request.offerId());
        }
        if (offer.startDate().isBefore(LocalDate.now())) {
            return failed("OFFER_UNAVAILABLE", "Start date is in the past");
        }

        InsuranceProgram program = programs.findById(offer.programId()).orElse(null);
        if (program == null || !Boolean.TRUE.equals(program.getActive())) {
            return failed("OFFER_UNAVAILABLE", "Insurance program is not on sale");
        }

        long days = ChronoUnit.DAYS.between(offer.startDate(), offer.endDate());
        if (days <= 0) {
            return failed("OFFER_UNAVAILABLE", "Coverage period is too short");
        }

        BigDecimal coefficient = coefficientForAge(DEFAULT_AGE);
        long totalPrice = program.getDailyRate() * days * offer.passengers();
        totalPrice = BigDecimal.valueOf(totalPrice)
                .multiply(coefficient)
                .setScale(0, RoundingMode.HALF_UP)
                .longValue();

        Policy policy = policies.saveAndFlush(new Policy(
                program,
                offer.startDate(),
                offer.endDate(),
                request.requestId(),
                "CONFIRMED",
                totalPrice,
                CURRENCY
        ));

        return new ReserveResponse(
                SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.RESERVED,
                String.valueOf(policy.getId()),
                totalPrice,
                CURRENCY,
                null);
    }

    @Transactional(readOnly = true)
    public Optional<ReserveResponse> replay(String requestId) {
        return policies.findByRequestId(requestId).map(this::replayOf);
    }

    private ReserveResponse replayOf(Policy policy) {
        if ("CANCELLED".equals(policy.getStatus())) {
            return new ReserveResponse(
                    SupplierOperationStatus.FAILED,
                    SupplierBookingStatus.CANCELLED,
                    String.valueOf(policy.getId()),
                    null,
                    null,
                    new SupplierError("INVALID_STATE",
                            "Policy for this requestId was already cancelled"));
        }
        return new ReserveResponse(
                SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.RESERVED,
                String.valueOf(policy.getId()),
                policy.getTotalPrice(),
                policy.getCurrency(),
                null);
    }

    private BigDecimal coefficientForAge(int age) {
        return ageBands.findAll().stream()
                .filter(b -> b.getAgeFrom() <= age && age <= b.getAgeTo())
                .findFirst()
                .map(AgeBand::getCoefficient)
                .orElse(BigDecimal.ONE);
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
