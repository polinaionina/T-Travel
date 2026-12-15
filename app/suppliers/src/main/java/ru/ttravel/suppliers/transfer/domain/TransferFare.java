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

    /** URL фотографии транспорта. */
    @Column(name = "image")
    private String image;

    /** Оценка гостей от 0 до 5. */
    @Column(name = "guest_rating")
    private Double guestRating;

    /** Количество отзывов. */
    @Column(name = "review_count")
    private Integer reviewCount;

    protected TransferFare() {
    }

    public TransferFare(TransferRoute route, String vehicleClass, Integer capacity, Long price) {
        this(route, vehicleClass, capacity, price, null, null, null);
    }

    public TransferFare(TransferRoute route, String vehicleClass, Integer capacity, Long price,
                        String image, Double guestRating, Integer reviewCount) {
        this.route = route;
        this.vehicleClass = vehicleClass;
        this.capacity = capacity;
        this.price = price;
        this.image = image;
        this.guestRating = guestRating;
        this.reviewCount = reviewCount;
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

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public Double getGuestRating() { return guestRating; }
    public void setGuestRating(Double guestRating) { this.guestRating = guestRating; }

    public Integer getReviewCount() { return reviewCount; }
    public void setReviewCount(Integer reviewCount) { this.reviewCount = reviewCount; }
}