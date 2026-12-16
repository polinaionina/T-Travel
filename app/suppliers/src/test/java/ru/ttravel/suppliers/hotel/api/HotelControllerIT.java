package ru.ttravel.suppliers.hotel.api;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import ru.ttravel.suppliers.AbstractIntegrationTest;

import java.time.LocalDate;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class HotelControllerIT extends AbstractIntegrationTest {

    @BeforeEach
    void setUp() {
        stubCities();
    }

    @Test
    void returnsHotelOffersForExistingCity() throws Exception {
        LocalDate checkIn = LocalDate.now().plusDays(1);
        LocalDate checkOut = checkIn.plusDays(2);

        mockMvc.perform(get("/hotel/offers")
                        .param("city", "1")
                        .param("dateFrom", checkIn.toString())
                        .param("dateTo", checkOut.toString())
                        .param("passengers", "1")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableOffers").isArray())
                .andExpect(jsonPath("$.availableOffers.length()").value(12));
    }

    @Test
    void returnsEmptyOffersForInvalidDates() throws Exception {
        LocalDate checkIn = LocalDate.now().plusDays(3);
        LocalDate checkOut = checkIn.minusDays(1);

        mockMvc.perform(get("/hotel/offers")
                        .param("city", "1")
                        .param("dateFrom", checkIn.toString())
                        .param("dateTo", checkOut.toString())
                        .param("passengers", "1")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableOffers").isArray())
                .andExpect(jsonPath("$.availableOffers.length()").value(0));
    }

    @Test
    void returnsEmptyOffersForUnknownCity() throws Exception {
        LocalDate checkIn = LocalDate.now().plusDays(1);
        LocalDate checkOut = checkIn.plusDays(2);

        mockMvc.perform(get("/hotel/offers")
                        .param("city", "999")
                        .param("dateFrom", checkIn.toString())
                        .param("dateTo", checkOut.toString())
                        .param("passengers", "1")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableOffers.length()").value(0));
    }
}
