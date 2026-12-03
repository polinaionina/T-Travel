package ru.ttravel.suppliers.hotel.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.hotel.domain.Hotel;

public interface HotelRepository extends JpaRepository<Hotel, Long> {}