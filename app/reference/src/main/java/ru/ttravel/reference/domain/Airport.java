package ru.ttravel.reference.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "airport")
public class Airport {

    @Id
    @Column(name = "code", length = 3, nullable = false)
    private String code;

    @Column(name = "city_id", nullable = false)
    private Long cityId;

    @Column(name = "name", nullable = false)
    private String name;

    protected Airport() {
    }

    public Airport(String code, Long cityId, String name) {
        this.code = code;
        this.cityId = cityId;
        this.name = name;
    }

    public String getCode() { return code; }
    public Long getCityId() { return cityId; }
    public String getName() { return name; }
}
