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
import ru.ttravel.suppliers.insurance.domain.InsuranceOption;
import ru.ttravel.suppliers.insurance.domain.InsuranceActivityType;
import ru.ttravel.suppliers.insurance.domain.InsuranceCoverageLevel;
import ru.ttravel.suppliers.insurance.repository.InsuranceProgramRepository;
import ru.ttravel.suppliers.insurance.repository.PolicyRepository;
import ru.ttravel.suppliers.insurance.repository.InsuranceCoverageLevelRepository;
import ru.ttravel.suppliers.insurance.repository.InsuranceActivityTypeRepository;
import ru.ttravel.suppliers.insurance.repository.InsuranceOptionRepository;
import ru.ttravel.suppliers.models.BookingStatus;
import ru.ttravel.suppliers.sim.FaultSimulator;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.time.ZoneOffset;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class InsuranceService {

    private static final String BASE_RISK = "Неотложная медицинская помощь";
    private static final String DEFAULT_ACTIVITY = "CALM";

    private final InsuranceProgramRepository programs;
    private final InsuranceCoverageLevelRepository levels;
    private final InsuranceActivityTypeRepository activities;
    private final InsuranceOptionRepository options;
    private final PolicyRepository policies;
    private final InsuranceReserveTx reserveTx;
    private final FaultSimulator faultSimulator;
    private static final Logger log = LoggerFactory.getLogger(InsuranceService.class);

    public InsuranceService(InsuranceProgramRepository programs,
                            InsuranceCoverageLevelRepository levels,
                            InsuranceActivityTypeRepository activities,
                            InsuranceOptionRepository options,
                            PolicyRepository policies,
                            InsuranceReserveTx reserveTx,
                            FaultSimulator faultSimulator) {
        this.programs = programs;
        this.levels = levels;
        this.activities = activities;
        this.options = options;
        this.policies = policies;
        this.reserveTx = reserveTx;
        this.faultSimulator = faultSimulator;
    }

    @Transactional(readOnly = true)
    public OfferResponse offers(OffersRequest request) {
        LocalDate start = request.dateFrom();
        LocalDate end = request.dateTo();
        if (start == null || end == null || end.isBefore(start)
                || start.isBefore(LocalDate.now(ZoneOffset.UTC))) {
            return new OfferResponse(List.of());
        }
        long days = ChronoUnit.DAYS.between(start, end) + 1;

        String activityCode = request.activityCode() != null ? request.activityCode() : DEFAULT_ACTIVITY;
        InsuranceActivityType activity = activities.findByCode(activityCode)
                .filter(a -> Boolean.TRUE.equals(a.getActive()))
                .orElse(null);
        if (activity == null) {
            throw new IllegalArgumentException("Недоступный тип отдыха: " + activityCode);
        }

        List<String> optionCodes = request.optionCodes() != null ? request.optionCodes() : List.of();
        List<InsuranceOption> selectedOptions = validateAndLoadOptions(optionCodes);

        int passengers = request.passengers() != null && request.passengers() > 0
                ? request.passengers()
                : 1;

        List<OfferDto<?>> offers = new ArrayList<>();
        for (InsuranceProgram program : programs.findByActiveTrue()) {
            for (InsuranceCoverageLevel level : levels.findByProgramIdOrderByAmount(program.getId())) {
                long optionsTotal = selectedOptions.stream().mapToLong(InsuranceOption::getPrice).sum();
                long price = InsurancePricing.price(program.getDailyRate(), days,
                        level.getPriceFactor(), activity.getPriceFactor(), optionsTotal) * passengers;

                InsuranceOffer details = new InsuranceOffer(
                        program.getName(),
                        BigDecimal.valueOf(level.getAmount()),
                        level.getCurrency(),
                        List.of(BASE_RISK),
                        start,
                        end,
                        "Действует в пределах поездки",
                        activity.getCode(),
                        optionCodes,
                        passengers);

                offers.add(new OfferDto<>(
                        OfferType.INSURANCE,
                        new InsuranceOfferId(program.getId(), level.getAmount(),
                                activity.getCode(), start, end, optionCodes, passengers).format(),
                        BigDecimal.valueOf(price).movePointLeft(2),
                        program.getCurrency(),
                        details));
            }
        }
        log.debug("Insurance offers: dateFrom={}, dateTo={}, found={}", start, end, offers.size());
        return new OfferResponse(offers);
    }

    private List<InsuranceOption> validateAndLoadOptions(List<String> optionCodes) {
        if (optionCodes == null || optionCodes.isEmpty()) {
            return List.of();
        }
        List<InsuranceOption> loaded = options.findByCodeIn(optionCodes);
        if (loaded.size() != optionCodes.size()
                || loaded.stream().anyMatch(o -> !Boolean.TRUE.equals(o.getActive()))) {
            throw new IllegalArgumentException("Недоступные дополнительные опции");
        }
        return loaded;
    }

    public record CatalogItem(Long id, String title, String description) {
    }

    public record CatalogResponse(
            List<CatalogItem> activities,
            List<CatalogItem> options
    ) {}

    @Transactional(readOnly = true)
    public CatalogResponse catalog() {
        List<CatalogItem> activityItems = this.activities.findAll().stream()
                .filter(a -> Boolean.TRUE.equals(a.getActive()))
                .map(a -> new CatalogItem(a.getId(), a.getName(), a.getDescription()))
                .toList();

        List<CatalogItem> optionItems = this.options.findAll().stream()
                .filter(o -> Boolean.TRUE.equals(o.getActive()))
                .map(o -> new CatalogItem(o.getId(), o.getName(), o.getDescription()))
                .toList();

        return new CatalogResponse(activityItems, optionItems);
    }

    public ReserveResponse reserve(ReserveRequest request) {
        log.info("Insurance reserve: requestId={}, offerId={}", request.requestId(), request.offerId());

        ReserveResponse response;
        try {
            response = reserveTx.reserve(request);
        } catch (DataIntegrityViolationException e) {
            log.warn("Insurance reserve: concurrent duplicate, returning existing policy: requestId={}",
                    request.requestId());
            response = reserveTx.replay(request.requestId()).orElseThrow(() -> e);
        }

        if (response.error() == null) {
            log.info("Insurance reserve done: requestId={}, policyId={}, bookingStatus={}, price={}",
                    request.requestId(), response.externalBookingId(),
                    response.bookingStatus(), response.price());
        } else {
            log.warn("Insurance reserve rejected: requestId={}, code={}, message={}",
                    request.requestId(), response.error().code(), response.error().message());
        }
        return response;
    }

    @Transactional
    public ConfirmResponse confirm(ConfirmRequest request) {
        log.info("Insurance confirm: requestId={}, policyId={}",
                request.requestId(), request.externalBookingId());

        Policy policy = find(request.externalBookingId());
        if (policy == null) {
            log.warn("Insurance confirm: policy not found: policyId={}", request.externalBookingId());
            return confirmFailed(request.externalBookingId(),
                    "BOOKING_NOT_FOUND", "Policy not found: " + request.externalBookingId());
        }
        if (policy.getStatus() == BookingStatus.CANCELLED) {
            log.warn("Insurance confirm: policy is cancelled: policyId={}", policy.getId());
            return confirmFailed(request.externalBookingId(),
                    "INVALID_STATE", "Policy is cancelled and cannot be confirmed");
        }
        var changedPrice = faultSimulator.getChangedPrice("insurance", policy.getTotalPrice());
        if (changedPrice.isPresent()) {
            log.info("Insurance confirm: simulated price change: policyId={}, oldPrice={}, newPrice={}",
                    policy.getId(), policy.getTotalPrice(), changedPrice.get());
            return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                    String.valueOf(policy.getId()), changedPrice.get(), policy.getCurrency(), null);
        }

        policy.confirm();
        policies.saveAndFlush(policy);
        log.info("Insurance confirm done: policyId={}, status={}", policy.getId(), policy.getStatus());
        return new ConfirmResponse(SupplierOperationStatus.SUCCESS,
                String.valueOf(policy.getId()), null);
    }

    @Transactional
    public CancelResponse cancel(CancelRequest request) {
        log.info("Insurance cancel: requestId={}, policyId={}",
                request.requestId(), request.externalBookingId());

        Policy policy = find(request.externalBookingId());
        if (policy == null) {
            log.warn("Insurance cancel: policy not found: policyId={}", request.externalBookingId());
            return new CancelResponse(SupplierOperationStatus.FAILED, SupplierBookingStatus.NOT_FOUND,
                    new SupplierError("BOOKING_NOT_FOUND",
                            "Policy not found: " + request.externalBookingId()));
        }
        if (policy.getStatus() == BookingStatus.CANCELLED) {
            log.info("Insurance cancel: already cancelled: policyId={}", policy.getId());
            return new CancelResponse(SupplierOperationStatus.SUCCESS, SupplierBookingStatus.CANCELLED, null);
        }
        boolean started = !LocalDate.now(ZoneOffset.UTC).isBefore(policy.getStartDate());
        if (policy.getStatus() == BookingStatus.CONFIRMED && started) {
            log.warn("Insurance cancel rejected: policy has already started: policyId={}, startDate={}",
                    policy.getId(), policy.getStartDate());
            return new CancelResponse(SupplierOperationStatus.FAILED, SupplierBookingStatus.CONFIRMED,
                    new SupplierError("INVALID_STATE", "Policy has already started and cannot be cancelled"));
        }
        policy.cancel(policy.getTotalPrice());
        policies.saveAndFlush(policy);
        log.info("Insurance cancel done: policyId={}, refund={}", policy.getId(), policy.getRefundAmount());
        return new CancelResponse(SupplierOperationStatus.SUCCESS, SupplierBookingStatus.CANCELLED, null);
    }

    @Transactional(readOnly = true)
    public BookingStatusResponse status(BookingStatusRequest request) {
        Policy policy = find(request.externalBookingId());
        if (policy == null) {
            log.info("Insurance status: policy not found: policyId={}", request.externalBookingId());
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND,
                    request.externalBookingId(), null);
        }
        log.debug("Insurance status: policyId={}, status={}", policy.getId(), policy.getStatus());
        return new BookingStatusResponse(SupplierBookingStatus.valueOf(policy.getStatus().name()),
                String.valueOf(policy.getId()), null);
    }

    @Transactional(readOnly = true)
    public BookingStatusResponse statusByRequestId(String requestId) {
        Policy policy = policies.findByRequestId(requestId).orElse(null);
        if (policy == null) {
            log.info("Insurance status by requestId: policy not found: requestId={}", requestId);
            return new BookingStatusResponse(SupplierBookingStatus.NOT_FOUND, null, null);
        }
        log.debug("Insurance status by requestId: policyId={}, status={}", policy.getId(), policy.getStatus());
        return new BookingStatusResponse(SupplierBookingStatus.valueOf(policy.getStatus().name()),
                String.valueOf(policy.getId()), null);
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
}