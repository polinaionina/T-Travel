package ru.ttravel.reference.api;

import org.junit.jupiter.api.Test;
import ru.ttravel.reference.AbstractIntegrationTest;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CityControllerIT extends AbstractIntegrationTest {

    @Test
    void returnsAllCities() throws Exception {
        mockMvc.perform(get("/cities"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6))
                .andExpect(jsonPath("$[0].code").value("MOW"));
    }

    @Test
    void returnsCityById() throws Exception {
        mockMvc.perform(get("/cities/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("MOW"))
                .andExpect(jsonPath("$.name").value("Moscow"));
    }

    @Test
    void returnsNotFoundForUnknownCity() throws Exception {
        mockMvc.perform(get("/cities/999"))
                .andExpect(status().isNotFound());
    }
}
