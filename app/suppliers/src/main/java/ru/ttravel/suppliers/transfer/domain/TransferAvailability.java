package ru.ttravel.suppliers.transfer.domain;

import java.time.LocalDate;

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

/** Number of free vehicles of a fare on one calendar date (UTC). The source of truth for selling transfers. */
@Entity
@Table(name = "transfer_availability",
        uniqueConstraints = @UniqueConstraint(columnNames = {"fare_id", "date"}))
public class TransferAvailability {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fare_id", referencedColumnName = "id", nullable = false)
    private TransferFare fare;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    /** Free vehicles for this date. Never negative. */
    @Column(name = "vehicles_available", nullable = false)
    private Integer vehiclesAvailable;

    protected TransferAvailability() {
    }

    public TransferAvailability(TransferFare fare, LocalDate date, Integer vehiclesAvailable) {
        this.fare = fare;
        this.date = date;
        this.vehiclesAvailable = vehiclesAvailable;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public TransferFare getFare() { return fare; }
    public void setFare(TransferFare fare) { this.fare = fare; }
    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public Integer getVehiclesAvailable() { return vehiclesAvailable; }
    public void setVehiclesAvailable(Integer vehiclesAvailable) { this.vehiclesAvailable = vehiclesAvailable; }
}