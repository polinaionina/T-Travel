package ru.ttravel.suppliers.hotel.domain;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import ru.ttravel.suppliers.models.BookingStatus;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class BookingTest {

    private static final LocalDate CHECK_IN = LocalDate.of(2026, 5, 12);
    private static final LocalDate CHECK_OUT = LocalDate.of(2026, 5, 15);

    private Booking newBooking(BookingStatus status) {
        return new Booking(null, CHECK_IN, CHECK_OUT, 2, "req-1", status, 30_000L);
    }

    @Nested
    @DisplayName("confirm()")
    class Confirm {

        @Test
        @DisplayName("RESERVED -> CONFIRMED")
        void reservedBecomesConfirmed() {
            var booking = newBooking(BookingStatus.RESERVED);

            booking.confirm();

            assertThat(booking.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
        }

        @Test
        @DisplayName("повторный confirm() ничего не меняет")
        void secondConfirmIsNoop() {
            var booking = newBooking(BookingStatus.RESERVED);
            booking.confirm();

            booking.confirm();

            assertThat(booking.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
            assertThat(booking.getCancelledAt()).isNull();
        }

        @Test
        @DisplayName("confirm() брони, созданной сразу как CONFIRMED, ничего не меняет")
        void confirmOnConfirmedIsNoop() {
            var booking = newBooking(BookingStatus.CONFIRMED);

            booking.confirm();

            assertThat(booking.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
        }

        @Test
        @DisplayName("confirm() отменённой брони бросает IllegalStateException")
        void confirmCancelledThrows() {
            var booking = newBooking(BookingStatus.RESERVED);
            booking.cancel();

            assertThatThrownBy(booking::confirm)
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessageContaining("CANCELLED");
            assertThat(booking.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        }
    }

    @Nested
    @DisplayName("cancel()")
    class Cancel {

        @Test
        @DisplayName("из RESERVED даёт CANCELLED и заполняет cancelledAt")
        void cancelFromReserved() {
            var booking = newBooking(BookingStatus.RESERVED);
            assertThat(booking.getCancelledAt()).isNull();

            OffsetDateTime before = OffsetDateTime.now(ZoneOffset.UTC);
            booking.cancel();
            OffsetDateTime after = OffsetDateTime.now(ZoneOffset.UTC);

            assertThat(booking.getStatus()).isEqualTo(BookingStatus.CANCELLED);
            assertThat(booking.getCancelledAt()).isNotNull().isBetween(before, after);
            assertThat(booking.getCancelledAt().getOffset()).isEqualTo(ZoneOffset.UTC);
        }

        @Test
        @DisplayName("из CONFIRMED даёт CANCELLED и заполняет cancelledAt")
        void cancelFromConfirmed() {
            var booking = newBooking(BookingStatus.RESERVED);
            booking.confirm();

            booking.cancel();

            assertThat(booking.getStatus()).isEqualTo(BookingStatus.CANCELLED);
            assertThat(booking.getCancelledAt()).isNotNull();
        }

        @Test
        @DisplayName("повторный cancel() не перезаписывает время первой отмены")
        void secondCancelKeepsFirstTimestamp() throws InterruptedException {
            var booking = newBooking(BookingStatus.RESERVED);
            booking.cancel();
            OffsetDateTime firstCancelledAt = booking.getCancelledAt();

            Thread.sleep(5);
            booking.cancel();

            assertThat(booking.getCancelledAt()).isEqualTo(firstCancelledAt);
            assertThat(booking.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        }
    }

    @Nested
    @DisplayName("конструктор")
    class Constructor{

        @Test
        @DisplayName("createdAt заполнен и в UTC")
        void createdAtIsSetInUtc() {
            OffsetDateTime before = OffsetDateTime.now(ZoneOffset.UTC);
            var booking = newBooking(BookingStatus.RESERVED);
            OffsetDateTime after = OffsetDateTime.now(ZoneOffset.UTC);

            assertThat(booking.getCreatedAt()).isNotNull().isBetween(before, after);
            assertThat(booking.getCreatedAt().getOffset()).isEqualTo(ZoneOffset.UTC);
        }

        @Test
        @DisplayName("поля из конструктора сохраняются, cancelledAt пуст")
        void fieldsAreStored() {
            var booking = newBooking(BookingStatus.RESERVED);

            assertThat(booking.getRoomType()).isNull();
            assertThat(booking.getCheckIn()).isEqualTo(CHECK_IN);
            assertThat(booking.getCheckOut()).isEqualTo(CHECK_OUT);
            assertThat(booking.getGuests()).isEqualTo(2);
            assertThat(booking.getRequestId()).isEqualTo("req-1");
            assertThat(booking.getStatus()).isEqualTo(BookingStatus.RESERVED);
            assertThat(booking.getTotalPrice()).isEqualTo(30_000L);
            assertThat(booking.getCancelledAt()).isNull();
        }
    }
}