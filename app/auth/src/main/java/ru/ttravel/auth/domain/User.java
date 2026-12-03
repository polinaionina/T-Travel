package ru.ttravel.auth.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "users", schema = "orchestrator")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 255)
    private String email;

    @Column(length = 255)
    private String phone;

    @Column(length = 255)
    private String name;

    protected User() {
    }

    public User(String email, String phone, String name) {
        this.email = email;
        this.phone = phone;
        this.name = name;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getName() {
        return name;
    }
}