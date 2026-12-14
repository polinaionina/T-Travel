package ru.ttravel.suppliers.insurance.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "insurance_program")
public class InsuranceProgram {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "code", nullable = false, unique = true)
    private String code;

    @Column(name = "name", nullable = false)
    private String name;

    /** Where the program is valid: RU, EUROPE or WORLD. */
    @Column(name = "coverage_area", nullable = false)
    private String coverageArea;

    /** Base price per day in kopecks, before the coverage and activity factors. */
    @Column(name = "daily_rate", nullable = false)
    private Long dailyRate;

    /** Currency of the price, e.g. RUB. */
    @Column(name = "currency", length = 3, nullable = false)
    private String currency;

    @Column(name = "active", nullable = false)
    private Boolean active;

    protected InsuranceProgram() {}

    public InsuranceProgram(String code, String name, String coverageArea,
                            Long dailyRate, String currency, Boolean active) {
        this.code = code; this.name = name; this.coverageArea = coverageArea;
        this.dailyRate = dailyRate; this.currency = currency; this.active = active;
    }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public String getCoverageArea() { return coverageArea; }
    public Long getDailyRate() { return dailyRate; }
    public String getCurrency() { return currency; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}