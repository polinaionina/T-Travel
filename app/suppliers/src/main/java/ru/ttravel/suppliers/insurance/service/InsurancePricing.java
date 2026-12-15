package ru.ttravel.suppliers.insurance.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class InsurancePricing {

    private InsurancePricing() {}

    public static long price(long dailyRate, long days, BigDecimal coverageFactor,
                             BigDecimal activityFactor, long optionsTotal) {
        long base = BigDecimal.valueOf(dailyRate)
                .multiply(BigDecimal.valueOf(days))
                .multiply(coverageFactor)
                .multiply(activityFactor)
                .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
                .longValueExact() * 100;
        return base + optionsTotal;
    }
}