package ru.ttravel.contracts.offer;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record InsuranceOffer(
        String programName,
        BigDecimal coverageAmount,
        String currency,
        List<String> coveredRisks,
        LocalDate validFrom,
        LocalDate validUntil,
        String insuranceConditions,
        String activityCode,
        List<String> optionCodes,
        Integer insuredPassengers
) {}