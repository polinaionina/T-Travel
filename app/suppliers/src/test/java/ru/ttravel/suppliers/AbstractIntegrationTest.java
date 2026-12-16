package ru.ttravel.suppliers;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import ru.ttravel.contracts.reference.CityDto;

import java.util.List;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
@ContextConfiguration(classes = AbstractIntegrationTest.TestConfig.class)
public abstract class AbstractIntegrationTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17")
            .withDatabaseName("reference")
            .withUsername("postgres")
            .withPassword("postgres");

    protected MockMvc mockMvc;

    @BeforeEach
    void setUpMockMvc(@Autowired WebApplicationContext context) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("reference.url", () -> "http://localhost");
    }

    protected void stubCities() {
        // cities are stubbed before startup via TestConfig
    }

    @TestConfiguration
    static class TestConfig {

        @Bean
        @Primary
        public ReferenceClient referenceClient() {
            ReferenceClient client = mock(ReferenceClient.class);
            when(client.loadCities()).thenReturn(List.of(
                    new CityDto(1L, "MOW", "Moscow", "RU", "Europe/Moscow", 55.7558, 37.6173, List.of()),
                    new CityDto(2L, "LED", "Saint Petersburg", "RU", "Europe/Moscow", 59.9343, 30.3351, List.of())
            ));
            return client;
        }
    }
}
