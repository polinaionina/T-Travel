package ru.ttravel.suppliers.transfer.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A route inside a city, e.g. airport to city centre. */
@Entity
@Table(name = "transfer_route")
public class TransferRoute {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Id of the city in the reference service. No foreign key: the table lives in another database. */
    @Column(name = "city_id", nullable = false)
    private Long cityId;

    @Column(name = "from_point", nullable = false)
    private String fromPoint;

    @Column(name = "to_point", nullable = false)
    private String toPoint;

    @Column(name = "distance_km", nullable = false)
    private Integer distanceKm;

    @Column(name = "duration_min", nullable = false)
    private Integer durationMin;

    protected TransferRoute() {
    }

    public TransferRoute(Long cityId, String fromPoint, String toPoint,
                         Integer distanceKm, Integer durationMin) {
        this.cityId = cityId;
        this.fromPoint = fromPoint;
        this.toPoint = toPoint;
        this.distanceKm = distanceKm;
        this.durationMin = durationMin;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCityId() { return cityId; }
    public void setCityId(Long cityId) { this.cityId = cityId; }
    public String getFromPoint() { return fromPoint; }
    public void setFromPoint(String fromPoint) { this.fromPoint = fromPoint; }
    public String getToPoint() { return toPoint; }
    public void setToPoint(String toPoint) { this.toPoint = toPoint; }
    public Integer getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Integer distanceKm) { this.distanceKm = distanceKm; }
    public Integer getDurationMin() { return durationMin; }
    public void setDurationMin(Integer durationMin) { this.durationMin = durationMin; }
}