package ru.ttravel.suppliers.insurance.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;


@Entity
@Table(name = "insurance_coverage_level",
        uniqueConstraints = @UniqueConstraint(columnNames = {"program_id", "amount"}))
public class InsuranceCoverageLevel {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "program_id", nullable = false)
    private InsuranceProgram program;

    /** Insured sum in whole units of {@link #currency}, e.g. 50000. Display only, never charged. */
    @Column(name = "amount", nullable = false)
    private Long amount;

    /** Currency of the insured sum, e.g. EUR. Not the price currency. */
    @Column(name = "currency", length = 3, nullable = false)
    private String currency;

    /** Multiplier applied to the base price for this sum. */
    @Column(name = "price_factor", nullable = false, precision = 5, scale = 2)
    private BigDecimal priceFactor;

    protected InsuranceCoverageLevel() {}

    public InsuranceCoverageLevel(InsuranceProgram program, Long amount,
                                  String currency, BigDecimal priceFactor) {
        this.program = program; this.amount = amount;
        this.currency = currency; this.priceFactor = priceFactor;
    }

    public Long getId() { return id; }
    public InsuranceProgram getProgram() { return program; }
    public Long getAmount() { return amount; }
    public String getCurrency() { return currency; }
    public BigDecimal getPriceFactor() { return priceFactor; }
}
