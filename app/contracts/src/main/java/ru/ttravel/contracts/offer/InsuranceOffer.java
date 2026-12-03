package ru.ttravel.contracts.offer;

import java.math.BigDecimal;
import java.time.LocalDate;

public record InsuranceOffer(
        String programName,
        BigDecimal coverageAmount,
        String currency,
        java.util.List<String> coveredRisks,
        LocalDate validFrom,
        LocalDate validUntil,
        String insuranceConditions
) {}