package ru.ttravel.orchestrator.payment;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.order.PaymentResponse;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.models.EventType;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.order.OrderTransitionService;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PaymentService {

    private final OrderRepository orderRepository;
    private final OrderTransitionService transitionService;

    private final Map<String, PaymentResponse> payments = new ConcurrentHashMap<>();

    public PaymentService(
            OrderRepository orderRepository,
            OrderTransitionService transitionService
    ) {
        this.orderRepository = orderRepository;
        this.transitionService = transitionService;
    }

    /**
     * Инициирует оплату заказа. Для режима имитации сразу переводит заказ в CONFIRMED.
     */
    @Transactional
    public PaymentResponse initiatePayment(Long orderId, String idempotencyKey)
            throws OrchestratorException {
        TripOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ru.ttravel.orchestrator.domain.exceptions.OrderNotFoundException(orderId));

        if (order.getStatus() != OrderStatus.PAYMENT_PENDING) {
            throw new ru.ttravel.orchestrator.domain.exceptions.InvalidRequestException(
                    "Оплата недоступна в статусе " + order.getStatus()
            );
        }

        PaymentResponse existing = payments.get(idempotencyKey);
        if (existing != null) {
            return existing;
        }

        PaymentResponse response = new PaymentResponse(
                UUID.randomUUID().toString(),
                "http://localhost/payment-simulator?orderId=" + orderId,
                "PENDING"
        );
        payments.put(idempotencyKey, response);

        processPayment(orderId);

        return response;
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
