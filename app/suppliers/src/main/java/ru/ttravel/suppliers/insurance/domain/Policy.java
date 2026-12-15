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

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import ru.ttravel.suppliers.models.BookingStatus;

/**
 * An issued insurance policy: the "booking" of the insurance simulator.
 * <p>
 * A repeated request with the same {@code requestId} does not issue a new
 * policy but returns the existing one, which is why {@code requestId} is unique.
 * <p>
 * The status, cancellation time and refund are changed only together,
 * via {@link #cancel(Long)}.
 */
@Entity
@Table(name = "policy")
public class Policy {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "program_id", nullable = false)
    private InsuranceProgram program;

    /** Chosen insured sum, copied from the offer. */
    @Column(name = "coverage_amount", nullable = false)
    private Long coverageAmount;

    @Column(name = "activity_code", length = 32, nullable = false)
    private String activityCode;

    /** Comma-separated codes of the chosen options, null if none. */
    @Column(name = "options")
    private String options;

    /** First day of coverage, inclusive. */
    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    /** Last day of coverage, inclusive. */
    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "request_id", nullable = false, unique = true)
    private String requestId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private BookingStatus status;

    /** Total price in kopecks. */
    @Column(name = "total_price", nullable = false)
    private Long totalPrice;

    @Column(name = "currency", length = 3, nullable = false)
    private String currency;

    /** Number of insured passengers. */
    @Column(name = "insured_passengers", nullable = false)
    private Integer insuredPassengers;

    @Column(name = "refund_amount")
    private Long refundAmount;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "cancelled_at")
    private OffsetDateTime cancelledAt;

    protected Policy() {}

    public Policy(InsuranceProgram program, Long coverageAmount, String activityCode, String options,
                  LocalDate startDate, LocalDate endDate, String requestId,
                  BookingStatus status, Long totalPrice, String currency, Integer insuredPassengers) {
        this.program = program; this.coverageAmount = coverageAmount;
        this.activityCode = activityCode; this.options = options;
        this.startDate = startDate; this.endDate = endDate; this.requestId = requestId;
        this.status = status; this.totalPrice = totalPrice; this.currency = currency;
        this.insuredPassengers = insuredPassengers != null && insuredPassengers > 0 ? insuredPassengers : 1;
        this.createdAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public Long getId() { return id; }
    public InsuranceProgram getProgram() { return program; }
    public LocalDate getStartDate() { return startDate; }
    public LocalDate getEndDate() { return endDate; }
    public String getRequestId() { return requestId; }
    public BookingStatus getStatus() { return status; }
    public Long getTotalPrice() { return totalPrice; }
    public String getCurrency() { return currency; }
    public Integer getInsuredPassengers() { return insuredPassengers; }
    public Long getRefundAmount() { return refundAmount; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getCancelledAt() { return cancelledAt; }

    public void confirm() {
        if (status == BookingStatus.CONFIRMED) return;
        if (status != BookingStatus.RESERVED) {
            throw new IllegalStateException("Cannot confirm policy in status " + status);
        }
        status = BookingStatus.CONFIRMED;
    }

    public void cancel(Long refund) {
        if (status == BookingStatus.CANCELLED) return;
        status = BookingStatus.CANCELLED;
        cancelledAt = OffsetDateTime.now(ZoneOffset.UTC);
        refundAmount = refund;
    }
}