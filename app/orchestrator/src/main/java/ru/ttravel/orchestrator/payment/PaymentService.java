package ru.ttravel.orchestrator.payment;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.models.EventType;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.order.OrderTransitionService;

@Service
public class PaymentService {

    private final OrderRepository orderRepository;
    private final OrderTransitionService transitionService;

    public PaymentService(
            OrderRepository orderRepository,
            OrderTransitionService transitionService
    ) {
        this.orderRepository = orderRepository;
        this.transitionService = transitionService;
    }

    /**
     * Заглушка оплаты для MVP.
     * Все заказы в статусе PAYMENT_PENDING автоматически переводятся в CONFIRMED.
     */
    @Transactional
    public void processPayment(Long orderId) throws OrchestratorException {
        TripOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ru.ttravel.orchestrator.domain.exceptions.OrderNotFoundException(orderId));

        if (order.getStatus() != OrderStatus.PAYMENT_PENDING) {
            return;
        }

        transitionService.transition(
                order,
                OrderStatus.CONFIRMED,
                EventType.ORDER_CONFIRMED,
                "Оплата прошла успешно"
        );
    }
}
