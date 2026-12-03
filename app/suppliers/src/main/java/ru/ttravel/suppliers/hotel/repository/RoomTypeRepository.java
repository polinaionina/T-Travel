package ru.ttravel.suppliers.hotel.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.hotel.domain.RoomType;

public interface RoomTypeRepository extends JpaRepository<RoomType, Long> {}