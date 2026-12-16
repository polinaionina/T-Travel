package ru.ttravel.orchestrator.api.controller;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import ru.ttravel.contracts.offer.OfferResponse;
import ru.ttravel.contracts.supplier.request.OffersRequest;
import ru.ttravel.orchestrator.AbstractIntegrationTest;
import ru.ttravel.orchestrator.providers.SupplierClient;

import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class OfferControllerIT extends AbstractIntegrationTest {

    @MockitoBean
    private SupplierClient supplierClient;

    @Test
    void returnsOffersFromSupplier() throws Exception {
        when(supplierClient.offers(any(OffersRequest.class)))
                .thenReturn(new OfferResponse(List.of()));

        mockMvc.perform(get("/offers")
                        .param("type", "HOTEL")
                        .param("city", "1")
                        .param("dateFrom", LocalDate.now().plusDays(1).toString())
                        .param("dateTo", LocalDate.now().plusDays(3).toString())
                        .param("passengers", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableOffers").isArray());
    }
}
