package ru.ttravel.orchestrator.api.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.TestPropertySource;
import ru.ttravel.orchestrator.AbstractIntegrationTest;
import ru.ttravel.orchestrator.domain.data.OrderComponent;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.models.ComponentType;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.order.UserService;

import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = "spring.jpa.open-in-view=false")
class OrderControllerIT extends AbstractIntegrationTest {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private UserService userService;

    @Test
    void listsOrderComponentsWithOpenInViewDisabled() throws Exception {
        long userId = 910001L;
        userService.ensureUserExists(userId);
        String key = UUID.randomUUID().toString();
        TripOrder order = new TripOrder(userId, "RUB", key, key);
        order.addComponent(new OrderComponent(ComponentType.FLIGHT, 12000L, "RUB", "flight-1", null));
        order.addComponent(new OrderComponent(ComponentType.TRANSFER, 3000L, "RUB", "transfer-1", null));
        orderRepository.saveAndFlush(order);

        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(userId, null, List.of()));
        SecurityContextHolder.setContext(context);
        try {
            mockMvc.perform(get("/orders").param("size", "1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content[0].totalPrice").value(15000))
                    .andExpect(jsonPath("$.content[0].components[0].type").value("FLIGHT"))
                    .andExpect(jsonPath("$.content[0].components[1].type").value("TRANSFER"));

            mockMvc.perform(get("/orders").param("status", "DRAFT"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content[0].components.length()").value(2));

            mockMvc.perform(post("/orders").header("Idempotency-Key", key))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(order.getId()))
                    .andExpect(jsonPath("$.components.length()").value(2));
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
