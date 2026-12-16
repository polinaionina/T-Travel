package ru.ttravel.suppliers.hotel.api;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import ru.ttravel.contracts.offer.OfferDto;
import ru.ttravel.contracts.offer.OfferResponse;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.suppliers.AbstractIntegrationTest;

import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class HotelBookingFlowIT extends AbstractIntegrationTest {

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        stubCities();
    }

    @Test
    void reserveConfirmAndCancelHotelOffer() throws Exception {
        LocalDate checkIn = LocalDate.now().plusDays(1);
        LocalDate checkOut = checkIn.plusDays(2);

        String offersResponse = mockMvc.perform(get("/hotel/offers")
                        .param("city", "1")
                        .param("dateFrom", checkIn.toString())
                        .param("dateTo", checkOut.toString())
                        .param("passengers", "1")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        OfferResponse offers = objectMapper.readValue(offersResponse, OfferResponse.class);
        assertThat(offers.availableOffers()).isNotEmpty();

        OfferDto<?> offer = offers.availableOffers().get(0);
        String requestId = UUID.randomUUID().toString();

        String reserveResponse = mockMvc.perform(post("/hotel/reserve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReserveRequest(
                                1L, 1L, offer.offerId(), requestId
                        ))))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        ReserveResponse reserve = objectMapper.readValue(reserveResponse, ReserveResponse.class);
        assertThat(reserve.operationStatus().name()).isEqualTo("SUCCESS");
        assertThat(reserve.externalBookingId()).isNotBlank();

        String confirmResponse = mockMvc.perform(post("/hotel/confirm/{id}", reserve.externalBookingId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ConfirmRequest(
                                1L, 1L, reserve.externalBookingId(), requestId
                        ))))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        ConfirmResponse confirm = objectMapper.readValue(confirmResponse, ConfirmResponse.class);
        assertThat(confirm.status().name()).isEqualTo("SUCCESS");

        String cancelResponse = mockMvc.perform(post("/hotel/cancel/{id}", reserve.externalBookingId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CancelRequest(
                                1L, 1L, reserve.externalBookingId(), requestId
                        ))))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        CancelResponse cancel = objectMapper.readValue(cancelResponse, CancelResponse.class);
        assertThat(cancel.status().name()).isEqualTo("SUCCESS");
        assertThat(cancel.bookingStatus().name()).isEqualTo("CANCELLED");
    }
}
