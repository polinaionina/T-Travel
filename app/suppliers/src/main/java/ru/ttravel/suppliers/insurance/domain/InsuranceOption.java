package ru.ttravel.suppliers.insurance.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "insurance_option")
public class InsuranceOption {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Part of the offerId, so it must not contain an underscore or a plus sign. */
    @Column(name = "code", nullable = false, unique = true)
    private String code;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "description", length = 500)
    private String description;

    /** Fixed price of the option in kopecks, added once per policy. */
    @Column(name = "price", nullable = false)
    private Long price;

    @Column(name = "active", nullable = false)
    private Boolean active;

    protected InsuranceOption() {}

    public InsuranceOption(String code, String name, String description, Long price, Boolean active) {
        this.code = code; this.name = name; this.description = description;
        this.price = price; this.active = active;
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public Long getPrice() { return price; }
    public Boolean getActive() { return active; }
}
