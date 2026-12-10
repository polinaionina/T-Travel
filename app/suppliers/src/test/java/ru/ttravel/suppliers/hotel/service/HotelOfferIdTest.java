package ru.ttravel.suppliers.hotel.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class HotelOfferIdTest {

    private static final LocalDate CHECK_IN = LocalDate.of(2026, 5, 12);
    private static final LocalDate CHECK_OUT = LocalDate.of(2026, 5, 15);

    @Nested
    @DisplayName("format()")
    class Format {

        @Test
        @DisplayName("формирует строку вида ht_<id>_<checkIn>_<checkOut>")
        void formatsExpectedString() {
            var id = new HotelOfferId(7L, CHECK_IN, CHECK_OUT);

            assertThat(id.format()).isEqualTo("ht_7_2026-05-12_2026-05-15");
        }
    }

    @Nested
    @DisplayName("parse()")
    class Parse {

        @Test
        @DisplayName("parse(format(x)) возвращает исходный объект")
        void roundTrip() {
            var original = new HotelOfferId(42L, CHECK_IN, CHECK_OUT);

            assertThat(HotelOfferId.parse(original.format())).isEqualTo(original);
        }

        @Test
        @DisplayName("разбирает корректную строку на поля")
        void parsesFields() {
            var parsed = HotelOfferId.parse("ht_5_2026-05-12_2026-05-15");

            assertThat(parsed).isNotNull();
            assertThat(parsed.roomTypeId()).isEqualTo(5L);
            assertThat(parsed.checkIn()).isEqualTo(CHECK_IN);
            assertThat(parsed.checkOut()).isEqualTo(CHECK_OUT);
        }

        @ParameterizedTest
        @NullAndEmptySource
        @ValueSource(strings = {" ", "   "})
        @DisplayName("null, пустая и пробельная строка дают null")
        void blankInputsReturnNull(String value) {
            assertThat(HotelOfferId.parse(value)).isNull();
        }

        @ParameterizedTest
        @ValueSource(strings = {
                "fl_5_2026-05-12_2026-05-15",
                "HT_5_2026-05-12_2026-05-15",
                "5_2026-05-12_2026-05-15_x"
        })
        @DisplayName("чужой префикс даёт null")
        void foreignPrefixReturnsNull(String value) {
            assertThat(HotelOfferId.parse(value)).isNull();
        }

        @ParameterizedTest
        @ValueSource(strings = {
                "ht_abc_2026-05-12_2026-05-15",
                "ht__2026-05-12_2026-05-15",
                "ht_1.5_2026-05-12_2026-05-15",
                "ht_99999999999999999999_2026-05-12_2026-05-15"
        })
        @DisplayName("нечисловой id даёт null")
        void nonNumericIdReturnsNull(String value) {
            assertThat(HotelOfferId.parse(value)).isNull();
        }

        @ParameterizedTest
        @ValueSource(strings = {
                "ht_5_2026-13-45_2026-05-15",
                "ht_5_2026-05-12_2026-02-30",
                "ht_5_2026-05-32_2026-06-01",
                "ht_5_12.05.2026_15.05.2026",
                "ht_5_not-a-date_2026-05-15",
                "ht_5__"
        })
        @DisplayName("неверная дата (в том числе 2026-13-45) даёт null")
        void invalidDateReturnsNull(String value) {
            assertThat(HotelOfferId.parse(value)).isNull();
        }

        @ParameterizedTest
        @ValueSource(strings = {
                "ht",
                "ht_5",
                "ht_5_2026-05-12",
                "ht_5_2026-05-12_2026-05-15_extra",
                "ht_5_2026-05-12__2026-05-15"
        })
        @DisplayName("неверное число частей даёт null")
        void wrongPartsCountReturnsNull(String value) {
            assertThat(HotelOfferId.parse(value)).isNull();
        }
    }
}