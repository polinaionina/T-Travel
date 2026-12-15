package ru.ttravel.auth.domain;

import jakarta.persistence.*;

import java.time.LocalDate;

@Entity
@Table(name = "users", schema = "orchestrator")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 255)
    private String email;

    @Column(name = "contact_email", length = 255)
    private String contactEmail;

    @Column(length = 255)
    private String phone;

    @Column(length = 255)
    private String name;

    @Column(name = "given_name", length = 255)
    private String givenName;

    @Column(name = "surname", length = 255)
    private String surname;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    @Column(name = "gender", length = 16)
    @Enumerated(EnumType.STRING)
    private Gender gender;

    protected User() {
    }

    public User(String email, String phone, String name) {
        this.email = email;
        this.phone = phone;
        this.name = name;
        this.contactEmail = email;
    }

    public enum Gender {
        FEMALE, MALE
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

    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }

    public String getGivenName() { return givenName; }
    public void setGivenName(String givenName) { this.givenName = givenName; }

    public String getSurname() { return surname; }
    public void setSurname(String surname) { this.surname = surname; }

    public LocalDate getBirthDate() { return birthDate; }
    public void setBirthDate(LocalDate birthDate) { this.birthDate = birthDate; }

    public Gender getGender() { return gender; }
    public void setGender(Gender gender) { this.gender = gender; }

    public void setPhone(String phone) { this.phone = phone; }
}