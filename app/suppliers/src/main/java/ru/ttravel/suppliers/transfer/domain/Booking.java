package ru.ttravel.suppliers.transfer.domain;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import ru.ttravel.suppliers.models.BookingStatus;

/** A transfer reservation in the transfer simulator. One booking takes one vehicle. */
@Entity(name = "TransferBooking")
@Table(name = "transfer_booking")
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fare_id", referencedColumnName = "id", nullable = false)
    private TransferFare fare;

    /** Pickup moment in UTC. Its UTC date is the date the vehicle is taken for. */
    @Column(name = "pickup_at", nullable = false)
    private OffsetDateTime pickupAt;

    /** Idempotency key sent by the orchestrator. Unique within the table. */
    @Column(name = "request_id", nullable = false, unique = true)
    private String requestId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private BookingStatus status;

    /** Price in kopecks. */
    @Column(name = "price", nullable = false)
    private Long price;

    /** Number of passengers. */
    @Column(name = "passengers", nullable = false)
    private Integer passengers;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "cancelled_at", nullable = true)
    private OffsetDateTime cancelledAt;

    protected Booking() {
    }

    public Booking(TransferFare fare, OffsetDateTime pickupAt, String requestId,
                   BookingStatus status, Long price, Integer passengers) {
        this.fare = fare;
        this.pickupAt = pickupAt;
        this.requestId = requestId;
        this.status = status;
        this.price = price;
        this.passengers = passengers != null && passengers > 0 ? passengers : 1;
        this.createdAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public Long getId() { return id; }
    public TransferFare getFare() { return fare; }
    public OffsetDateTime getPickupAt() { return pickupAt; }
    public String getRequestId() { return requestId; }
    public BookingStatus getStatus() { return status; }
    public Long getPrice() { return price; }
    public Integer getPassengers() { return passengers; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getCancelledAt() { return cancelledAt; }

    public void confirm() {
        if (status == BookingStatus.CONFIRMED) return;
        if (status != BookingStatus.RESERVED) {
            throw new IllegalStateException("Cannot confirm booking in status " + status);
        }
        status = BookingStatus.CONFIRMED;
    }

    public void cancel() {
        if (status == BookingStatus.CANCELLED) return;
        status = BookingStatus.CANCELLED;
        cancelledAt = OffsetDateTime.now(ZoneOffset.UTC);
    }
}