package ru.ttravel.suppliers;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.containers.PostgreSQLContainer;
import ru.ttravel.contracts.reference.CityDto;

import java.util.List;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        classes = {SuppliersApplication.class, AbstractIntegrationTest.TestConfig.class}
)
public abstract class AbstractIntegrationTest {

    private static final PostgreSQLContainer<?> POSTGRES;

    static {
        String url = System.getenv("IT_DB_URL");
        if (url == null || url.isBlank()) {
            POSTGRES = new PostgreSQLContainer<>("postgres:17")
                    .withDatabaseName("reference")
                    .withUsername("postgres")
                    .withPassword("postgres");
            POSTGRES.start();
            Runtime.getRuntime().addShutdownHook(new Thread(POSTGRES::stop));
        } else {
            POSTGRES = null;
        }
    }

    protected MockMvc mockMvc;

    @BeforeEach
    void setUpMockMvc(@Autowired WebApplicationContext context) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        if (POSTGRES != null) {
            registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
            registry.add("spring.datasource.username", POSTGRES::getUsername);
            registry.add("spring.datasource.password", POSTGRES::getPassword);
        } else {
            registry.add("spring.datasource.url", () -> System.getenv("IT_DB_URL"));
            registry.add("spring.datasource.username", () -> System.getenv("IT_DB_USERNAME"));
            registry.add("spring.datasource.password", () -> System.getenv("IT_DB_PASSWORD"));
        }
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("reference.url", () -> "http://localhost");
    }

    protected void stubCities() {
        // cities are stubbed before startup via TestConfig
    }

    @TestConfiguration
    static class TestConfig {

        @Bean
        public ObjectMapper objectMapper() {
            return new ObjectMapper();
        }

        @Bean
        @Primary
        public ReferenceClient referenceClient() {
            ReferenceClient client = mock(ReferenceClient.class);
            when(client.loadCities()).thenReturn(List.of(
                    new CityDto(1L, "MOW", "Moscow", "RU", "Europe/Moscow", 55.7558, 37.6173, List.of()),
                    new CityDto(2L, "LED", "Saint Petersburg", "RU", "Europe/Moscow", 59.9343, 30.3351, List.of()),
                    new CityDto(3L, "AER", "Sochi", "RU", "Europe/Moscow", 43.4499, 39.9569, List.of()),
                    new CityDto(4L, "KZN", "Kazan", "RU", "Europe/Moscow", 55.8304, 49.0661, List.of()),
                    new CityDto(5L, "KGD", "Kaliningrad", "RU", "Europe/Kaliningrad", 54.8904, 20.5926, List.of()),
                    new CityDto(6L, "SVX", "Yekaterinburg", "RU", "Asia/Yekaterinburg", 56.8389, 60.6057, List.of())
            ));
            return client;
        }
    }
}
