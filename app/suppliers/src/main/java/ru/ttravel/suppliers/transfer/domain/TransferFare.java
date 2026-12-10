package ru.ttravel.suppliers.transfer.domain;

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

/** A route sold in a given vehicle class. The pickup time is chosen by the client and is not stored here. */
@Entity
@Table(name = "transfer_fare",
        uniqueConstraints = @UniqueConstraint(columnNames = {"route_id", "vehicle_class"}))
public class TransferFare {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", referencedColumnName = "id", nullable = false)
    private TransferRoute route;

    /** Vehicle class code, e.g. {@code ECONOMY}, {@code COMFORT}, {@code MINIVAN}. */
    @Column(name = "vehicle_class", length = 16, nullable = false)
    private String vehicleClass;

    /** Maximum number of passengers. */
    @Column(name = "capacity", nullable = false)
    private Integer capacity;

    /** Price of one transfer in kopecks. */
    @Column(name = "price", nullable = false)
    private Long price;

    protected TransferFare() {
    }

    public TransferFare(TransferRoute route, String vehicleClass, Integer capacity, Long price) {
        this.route = route;
        this.vehicleClass = vehicleClass;
        this.capacity = capacity;
        this.price = price;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public TransferRoute getRoute() { return route; }
    public void setRoute(TransferRoute route) { this.route = route; }
    public String getVehicleClass() { return vehicleClass; }
    public void setVehicleClass(String vehicleClass) { this.vehicleClass = vehicleClass; }
    public Integer getCapacity() { return capacity; }
    public void setCapacity(Integer capacity) { this.capacity = capacity; }
    public Long getPrice() { return price; }
    public void setPrice(Long price) { this.price = price; }
}