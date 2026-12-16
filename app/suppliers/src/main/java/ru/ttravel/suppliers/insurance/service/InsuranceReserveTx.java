package ru.ttravel.suppliers.insurance.service;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierError;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.suppliers.insurance.domain.*;
import ru.ttravel.suppliers.insurance.repository.*;
import ru.ttravel.suppliers.models.BookingStatus;

@Component
public class InsuranceReserveTx {

    private final InsuranceProgramRepository programs;
    private final InsuranceCoverageLevelRepository levels;
    private final InsuranceActivityTypeRepository activities;
    private final InsuranceOptionRepository optionsRepo;
    private final PolicyRepository policies;

    public InsuranceReserveTx(InsuranceProgramRepository programs,
                              InsuranceCoverageLevelRepository levels,
                              InsuranceActivityTypeRepository activities,
                              InsuranceOptionRepository optionsRepo,
                              PolicyRepository policies) {
        this.programs = programs;
        this.levels = levels;
        this.activities = activities;
        this.optionsRepo = optionsRepo;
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
        if (offer == null || offer.end().isBefore(offer.start())) {
            return failed("INVALID_REQUEST", "Invalid offerId: " + request.offerId());
        }
        Set<String> codes = new HashSet<>(offer.options());
        if (codes.size() != offer.options().size()) {
            return failed("INVALID_REQUEST", "Duplicate options in offerId");
        }
        if (offer.start().isBefore(LocalDate.now(ZoneOffset.UTC))) {
            return failed("OFFER_UNAVAILABLE", "Start date is in the past");
        }

        InsuranceProgram program = programs.findById(offer.programId()).orElse(null);
        if (program == null || !Boolean.TRUE.equals(program.getActive())) {
            return failed("OFFER_UNAVAILABLE", "Program is not on sale");
        }
        InsuranceCoverageLevel level = levels
                .findByProgramIdAndAmount(program.getId(), offer.coverageAmount()).orElse(null);
        if (level == null) {
            return failed("OFFER_UNAVAILABLE", "Insured sum is not available: " + offer.coverageAmount());
        }
        InsuranceActivityType activity = activities.findByCode(offer.activity()).orElse(null);
        if (activity == null || !Boolean.TRUE.equals(activity.getActive())) {
            return failed("OFFER_UNAVAILABLE", "Activity type is not available: " + offer.activity());
        }
        List<InsuranceOption> options = codes.isEmpty() ? List.of() : optionsRepo.findByCodeIn(codes);
        if (options.size() != codes.size()
                || options.stream().anyMatch(o -> !Boolean.TRUE.equals(o.getActive()))) {
            return failed("OFFER_UNAVAILABLE", "Some options are not available");
        }

        long days = ChronoUnit.DAYS.between(offer.start(), offer.end()) + 1;   // both ends inclusive
        long optionsTotal = options.stream().mapToLong(InsuranceOption::getPrice).sum();
        int passengers = offer.passengers() != null && offer.passengers() > 0
                ? offer.passengers()
                : 1;
        long price = InsurancePricing.price(program.getDailyRate(), days,
                level.getPriceFactor(), activity.getPriceFactor(), optionsTotal) * passengers;

        String optionsText = codes.isEmpty() ? null : String.join(",", codes.stream().sorted().toList());
        Policy policy = policies.saveAndFlush(new Policy(
                program, level.getAmount(), activity.getCode(), optionsText,
                offer.start(), offer.end(), request.requestId(),
                BookingStatus.RESERVED, price, program.getCurrency(), passengers));

        return new ReserveResponse(SupplierOperationStatus.SUCCESS, SupplierBookingStatus.RESERVED,
                String.valueOf(policy.getId()), price, program.getCurrency(), null);
    }

    @Transactional(readOnly = true)
    public Optional<ReserveResponse> replay(String requestId) {
        return policies.findByRequestId(requestId).map(this::replayOf);
    }

    private ReserveResponse replayOf(Policy policy) {
        if (policy.getStatus() == BookingStatus.CANCELLED) {
            return new ReserveResponse(SupplierOperationStatus.FAILED, SupplierBookingStatus.CANCELLED,
                    String.valueOf(policy.getId()), null, null,
                    new SupplierError("INVALID_STATE", "Policy for this requestId was already cancelled"));
        }
        return new ReserveResponse(SupplierOperationStatus.SUCCESS,
                SupplierBookingStatus.valueOf(policy.getStatus().name()),
                String.valueOf(policy.getId()), policy.getTotalPrice(), policy.getCurrency(), null);
    }

    private ReserveResponse failed(String code, String message) {
        return new ReserveResponse(SupplierOperationStatus.FAILED, null, null, null, null,
                new SupplierError(code, message));
    }
}