package ru.ttravel.suppliers.insurance.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "insurance_activity_type")
public class InsuranceActivityType {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Part of the offerId, so it must not contain an underscore. */
    @Column(name = "code", nullable = false, unique = true)
    private String code;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "description")
    private String description;

    @Column(name = "price_factor", nullable = false, precision = 5, scale = 2)
    private BigDecimal priceFactor;

    @Column(name = "active", nullable = false)
    private Boolean active;

    protected InsuranceActivityType() {}

    public InsuranceActivityType(String code, String name, String description,
                                 BigDecimal priceFactor, Boolean active) {
        this.code = code; this.name = name; this.description = description;
        this.priceFactor = priceFactor; this.active = active;
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public BigDecimal getPriceFactor() { return priceFactor; }
    public Boolean getActive() { return active; }
}
