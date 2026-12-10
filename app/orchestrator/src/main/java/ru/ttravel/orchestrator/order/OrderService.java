package ru.ttravel.orchestrator.order;

import org.springframework.stereotype.Service;

import jakarta.validation.constraints.NotNull;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.exceptions.InvalidRequestException;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.exceptions.OrderNotFoundException;
import ru.ttravel.orchestrator.domain.models.ComponentStatus;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.domain.models.EventType;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.events.EventService;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final IdempotencyService idempotencyService;
    private final OrderTransitionService orderTransitionService;
    private final EventService eventService;
    private final UserService userService;

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private static final Set<ComponentStatus> ACTIVE_RESERVATION_STATUSES = Set.of(
        ComponentStatus.RESERVED,
        ComponentStatus.CONFIRMED,
        ComponentStatus.COMPENSATING,
        ComponentStatus.UNKNOWN,
        ComponentStatus.RESERVING
    );

    public record CreateOrderResult(TripOrder order, boolean created) {}

    public OrderService(
        OrderRepository orderRepository,
        IdempotencyService idempotencyService,
        OrderTransitionService orderTransitionService,
        EventService eventService,
        UserService userService
    ) {
        this.orderRepository = orderRepository;
        this.idempotencyService = idempotencyService;
        this.orderTransitionService = orderTransitionService;
        this.eventService = eventService;
        this.userService = userService;
    }

    @Transactional
    public CreateOrderResult createOrder(Long userId, String idempotencyKey)
            throws OrchestratorException {

        var existing = idempotencyService.findExistingOrder(userId, idempotencyKey);

        if (existing.isPresent()) {
            return new CreateOrderResult(existing.get(), false);
        }

        userService.ensureUserExists(userId);

        String requestHash = idempotencyService.calculateHash(
                userId.toString()
        );

        TripOrder order = new TripOrder(
                userId,
                "RUB",
                idempotencyKey,
                requestHash
        );

        TripOrder savedOrder = orderRepository.save(order);

        eventService.record(
                savedOrder.getId(),
                null,
                EventType.ORDER_CREATED,
                null,
                OrderStatus.DRAFT.name(),
                "Заказ создан",
                null
        );

        return new CreateOrderResult(savedOrder, true);
    }

    @Transactional(readOnly = true)
    public TripOrder getOrder(Long orderId) throws OrderNotFoundException {
        return orderRepository.findWithComponentsById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));
    }

    @Transactional(readOnly = true)
    public Page<TripOrder> getUserOrders(
            Long userId,
            OrderStatus status,
            Pageable pageable
    ) {
        if (status == null) {
            return orderRepository.findByUserId(userId, pageable);
        }

        return orderRepository.findByUserIdAndStatus(userId, status, pageable);
    }

    /**
     * Создаёт новый заказ с проверкой идемпотентности.
     *
     * @param userId идентификатор пользователя
     * @param currency валюта заказа
     * @param idempotencyKey ключ идемпотентности
     * @param requestHash хеш исходного запроса
     * @return созданный или ранее существующий заказ
     */
    public TripOrder createOrder(
        @NotNull Long userId,
        @NotNull String currency,
        @NotNull String idempotencyKey,
        @NotNull String requestHash
    ) throws OrchestratorException {
        var order = idempotencyService.checkIdempotency(userId, idempotencyKey, requestHash);
        if (order.isPresent()) {
            return order.get();
        }
        
        TripOrder newOrder = new TripOrder(
                userId,
                currency,
                idempotencyKey,
                requestHash
        );

        TripOrder savedOrder = orderRepository.save(newOrder);

        log.info("Order created: orderId={}, userId={}, currency={}",
                savedOrder.getId(),
                userId,
                currency
        );

        return savedOrder;
    }

    /**
     * Возвращает заказ пользователя.
     *
     * @param orderId идентификатор заказа
     * @param userId идентификатор пользователя
     * @return найденный заказ
     */
    public TripOrder getOrder(
        @NotNull Long orderId,
        @NotNull Long userId
    ) throws OrderNotFoundException {
        TripOrder tripOrder = orderRepository.findWithComponentsById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));

        if (!tripOrder.getUserId().equals(userId)) {
            throw new OrderNotFoundException(orderId);
        }

        return tripOrder;
    }

    /**
     * Возвращает страницу заказов пользователя.
     *
     * @param userId идентификатор пользователя
     * @param pageable параметры пагинации
     * @return страница заказов
     */
    @Transactional(readOnly = true)
    public Page<TripOrder> getUserOrders(
        @NotNull Long userId,
        @NotNull Pageable pageable
    ) {
        return orderRepository.findByUserId(userId, pageable);
    }

    /**
     * Отменяет заказ, если для этого не требуется компенсация.
     *
     * Если у заказа есть компоненты, которые уже резервируются,
     * зарезервированы, подтверждены или находятся в неопределённом
     * состоянии, отмена должна выполняться через CompensationService.
     *
     * @param orderId идентификатор заказа
     * @param userId идентификатор пользователя
     * @throws OrchestratorException если заказ нельзя отменить
     */
    @Transactional
    public void cancelOrder(Long orderId, Long userId) throws OrchestratorException {

        TripOrder order = getOrder(orderId, userId);

        log.info("Order cancellation requested: orderId={}, userId={}, status={}",
                orderId,
                userId,
                order.getStatus()
        );

        if (order.getStatus() == OrderStatus.CANCELLED) {
                log.debug("Order is already cancelled: orderId={}", orderId);
                return;
        }

        if (order.getStatus() == OrderStatus.CANCELLING) {
            log.debug("Order cancellation is already in progress: orderId={}", orderId);
            return;
        }

        boolean hasActiveReservations = order.activeComponents()
                .stream()
                .anyMatch(component ->
                        ACTIVE_RESERVATION_STATUSES.contains(component.getStatus())
                );

        if (hasActiveReservations) {
                log.warn("Order cannot be cancelled directly, compensation required: orderId={}",
                        orderId
                );
                throw new InvalidRequestException(
                        "Для отмены заказа требуется компенсация бронирований"
                );
        }

        if (order.getStatus() != OrderStatus.DRAFT
                && order.getStatus() != OrderStatus.PAYMENT_FAILED) {
            throw new InvalidRequestException(
                    "Для отмены заказа в статусе "
                            + order.getStatus()
                            + " требуется соответствующий процесс отмены"
            );
        }

        orderTransitionService.transition(
                order,
                OrderStatus.CANCELLED,
                EventType.ORDER_CANCELLED,
                "Заказ отменён пользователем"
        );
    }
}