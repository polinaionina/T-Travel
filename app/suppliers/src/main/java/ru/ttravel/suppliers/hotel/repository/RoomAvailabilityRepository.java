package ru.ttravel.suppliers.hotel.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.hotel.domain.RoomAvailability;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface RoomAvailabilityRepository extends JpaRepository<RoomAvailability, Long> {

    @Query("""
            select a from RoomAvailability a
            where a.roomType.id = :typeId and a.date >= :checkIn and a.date < :checkOut
            order by a.date
            """)
    List<RoomAvailability> findNights(@Param("typeId") Long typeId,
                                      @Param("checkIn") LocalDate checkIn,
                                      @Param("checkOut") LocalDate checkOut);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update RoomAvailability a set a.roomsAvailable = a.roomsAvailable - 1
            where a.roomType.id = :typeId and a.date >= :checkIn and a.date < :checkOut
              and a.roomsAvailable > 0
            """)
    int takeRooms(@Param("typeId") Long typeId,
                  @Param("checkIn") LocalDate checkIn,
                  @Param("checkOut") LocalDate checkOut);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update RoomAvailability a set a.roomsAvailable = a.roomsAvailable + 1
            where a.roomType.id = :typeId and a.date >= :checkIn and a.date < :checkOut
            """)
    int releaseRooms(@Param("typeId") Long typeId,
                     @Param("checkIn") LocalDate checkIn,
                     @Param("checkOut") LocalDate checkOut);
}