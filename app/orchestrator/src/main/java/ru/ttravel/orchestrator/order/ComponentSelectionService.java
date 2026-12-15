package ru.ttravel.orchestrator.order;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import ru.ttravel.contracts.order.OrderDto;
import ru.ttravel.contracts.order.SelectComponentRequest;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.orchestrator.api.mapper.OrderMapper;
import ru.ttravel.orchestrator.booking.ComponentProcessor;
import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.data.OrderComponent;
import ru.ttravel.orchestrator.domain.data.OrderComponent.ComponentItem;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.exceptions.ComponentNotFoundException;
import ru.ttravel.orchestrator.domain.exceptions.InvalidRequestException;
import ru.ttravel.orchestrator.domain.exceptions.OfferUnavailableException;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.exceptions.OrderNotFoundException;
import ru.ttravel.orchestrator.domain.exceptions.SupplierUnavailableException;
import ru.ttravel.orchestrator.domain.models.AttemptResult;
import ru.ttravel.orchestrator.domain.models.ComponentStatus;
import ru.ttravel.orchestrator.domain.models.ComponentType;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.domain.repositories.OrderComponentRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.providers.SupplierClient;
import ru.ttravel.orchestrator.providers.exceptions.SupplierException;
import ru.ttravel.orchestrator.providers.exceptions.SupplierRejectedException;
import ru.ttravel.orchestrator.providers.exceptions.SupplierTimeoutException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Выбор и замена компонента поездки.
 * <p>
 * Внешние HTTP-вызовы к поставщику выполняются <b>вне</b> транзакции БД, а изменения
 * состояния компонента фиксируются отдельными короткими транзакциями. Благодаря этому
 * запись {@code ComponentAttempt} и итоговый статус компонента (например, {@code FAILED}
 * или {@code UNKNOWN}) сохраняются даже при отказе поставщика.
 */
@Service
public class ComponentSelectionService {

    private static final long HOLD_MINUTES = 15;

    private final OrderRepository orderRepository;
    private final OrderComponentRepository componentRepository;
    private final ComponentProcessor componentProcessor;
    private final SupplierClient supplierClient;
    private final OrderMapper orderMapper;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    public ComponentSelectionService(
            OrderRepository orderRepository,
            OrderComponentRepository componentRepository,
            ComponentProcessor componentProcessor,
            SupplierClient supplierClient,
            OrderMapper orderMapper,
            ObjectMapper objectMapper,
            PlatformTransactionManager transactionManager
    ) {
        this.orderRepository = orderRepository;
        this.componentRepository = componentRepository;
        this.componentProcessor = componentProcessor;
        this.supplierClient = supplierClient;
        this.orderMapper = orderMapper;
        this.objectMapper = objectMapper;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public OrderDto deleteComponent(Long orderId, Long userId, Long componentId)
            throws OrchestratorException {
        TripOrder order = orderRepository.findWithComponentsById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));

        if (!order.getUserId().equals(userId)) {
            throw new OrderNotFoundException(orderId);
        }

        OrderStatus status = order.getStatus();
        if (status != OrderStatus.DRAFT && status != OrderStatus.ACTION_REQUIRED) {
            throw new InvalidRequestException(
                    "Нельзя удалить услугу в статусе " + status
            );
        }

        OrderComponent component = order.getComponents().stream()
                .filter(c -> c.getId().equals(componentId))
                .findFirst()
                .orElseThrow(() -> new ComponentNotFoundException(componentId));

        if (component.getStatus() == ComponentStatus.CANCELLED
                || component.getStatus() == ComponentStatus.PENDING
                || component.getStatus() == ComponentStatus.FAILED) {
            // already deleted or never reserved
            return orderMapper.toDto(order);
        }

        ComponentAttempt cancelAttempt = beginCancel(component.getId());

        if (component.getItems() != null && !component.getItems().isEmpty()) {
            for (ComponentItem item : component.getItems()) {
                if (item.externalBookingId() == null) {
                    continue;
                }
                CancelRequest cancelRequest = new CancelRequest(
                        order.getId(),
                        component.getId(),
                        item.externalBookingId(),
                        order.getId() + ":" + component.getId() + ":" + item.offerId() + ":CANCEL"
                );
                supplierClient.cancel(component.getType().name(), cancelRequest);
            }
        } else if (component.getExternalBookingId() != null) {
            CancelRequest cancelRequest = new CancelRequest(
                    order.getId(),
                    component.getId(),
                    component.getExternalBookingId(),
                    order.getId() + ":" + component.getId() + ":CANCEL"
            );
            supplierClient.cancel(component.getType().name(), cancelRequest);
        }

        finishCancel(component.getId(), cancelAttempt, AttemptResult.SUCCESS, null);

        TripOrder updated = orderRepository.findWithComponentsById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));
        updated.recalculateTotal();
        orderRepository.save(updated);

        return orderMapper.toDto(updated);
    }

    public OrderDto selectComponent(
            Long orderId,
            Long userId,
            ComponentType type,
            String offerId,
            Object offerSnapshot,
            List<SelectComponentRequest.SelectComponentItemRequest> items
    ) throws OrchestratorException {

        TripOrder order = orderRepository.findWithComponentsById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));

        if (!order.getUserId().equals(userId)) {
            throw new OrderNotFoundException(orderId);
        }

        OrderStatus status = order.getStatus();
        if (status != OrderStatus.DRAFT && status != OrderStatus.ACTION_REQUIRED) {
            throw new InvalidRequestException(
                    "Нельзя изменить состав заказа в статусе " + status
            );
        }

        List<ItemSelection> selections = buildSelections(type, offerId, items);

        // 1) Отмена прежнего компонента этого типа (внешний вызов — вне транзакции).
        cancelPreviousIfNeeded(order, type);

        // 2) Создание нового компонента и старт резервирования (короткая транзакция).
        PrepareResult prepared = beginReserve(order, type, selections, offerSnapshot);

        // 3) Последовательное резервирование участков у поставщика — вне транзакции.
        List<ReservedItem> reserved = new ArrayList<>();
        for (int i = 0; i < selections.size(); i++) {
            ItemSelection selection = selections.get(i);
            String requestId = order.getId() + ":" + prepared.componentId() + ":" + i + ":RESERVE";
            ReserveRequest reserveRequest = new ReserveRequest(
                    order.getId(),
                    prepared.componentId(),
                    selection.offerId(),
                    requestId,
                    selection.passengers()
            );

            ReserveResponse response;
            try {
                response = supplierClient.reserve(type.name(), reserveRequest);
            } catch (SupplierTimeoutException e) {
                rollbackReserved(orderId, type, reserved);
                finishReserve(
                        prepared.componentId(),
                        prepared.attempt(),
                        AttemptResult.TIMEOUT,
                        null,
                        e.getMessage()
                );
                throw new SupplierUnavailableException("Поставщик не ответил вовремя");
            } catch (SupplierRejectedException e) {
                rollbackReserved(orderId, type, reserved);
                String reason = e.getSupplierError() != null
                        ? e.getSupplierError().message()
                        : "Предложение недоступно";
                finishReserve(
                        prepared.componentId(),
                        prepared.attempt(),
                        AttemptResult.FAILED,
                        null,
                        reason
                );
                throw new OfferUnavailableException(reason);
            } catch (SupplierException e) {
                rollbackReserved(orderId, type, reserved);
                finishReserve(
                        prepared.componentId(),
                        prepared.attempt(),
                        AttemptResult.FAILED,
                        null,
                        e.getMessage()
                );
                throw new SupplierUnavailableException("Ошибка при обращении к поставщику");
            }

            if (response.operationStatus() != SupplierOperationStatus.SUCCESS
                    || response.externalBookingId() == null) {
                rollbackReserved(orderId, type, reserved);
                String reason = response.error() != null
                        ? response.error().message()
                        : "Предложение недоступно";
                finishReserve(
                        prepared.componentId(),
                        prepared.attempt(),
                        AttemptResult.FAILED,
                        null,
                        reason
                );
                throw new OfferUnavailableException(reason);
            }

            reserved.add(new ReservedItem(
                    selection,
                    response.externalBookingId(),
                    response.price() != null ? response.price() : 0L
            ));
        }

        completeReserveSuccess(
                orderId,
                prepared.componentId(),
                prepared.attempt(),
                reserved
        );

        TripOrder updated = orderRepository.findWithComponentsById(orderId)
                .orElseThrow(() -> new OrderNotFoundException(orderId));
        return orderMapper.toDto(updated);
    }

    private List<ItemSelection> buildSelections(
            ComponentType type,
            String offerId,
            List<SelectComponentRequest.SelectComponentItemRequest> items
    ) throws InvalidRequestException {
        if (items != null && !items.isEmpty()) {
            if (type != ComponentType.FLIGHT && type != ComponentType.TRANSFER) {
                throw new InvalidRequestException(
                        "Многокомпонентный выбор поддерживается только для перелётов и трансферов"
                );
            }
            return items.stream()
                    .map(item -> new ItemSelection(
                            item.direction(),
                            item.offerId(),
                            item.passengers() != null && item.passengers() > 0
                                    ? item.passengers()
                                    : 1
                    ))
                    .toList();
        }

        if (offerId == null || offerId.isBlank()) {
            throw new InvalidRequestException("Необходимо указать offerId или items");
        }

        return List.of(new ItemSelection("OUTBOUND", offerId, 1));
    }

    /**
     * Создаёт новый компонент и начинает резервирование в отдельной транзакции.
     */
    private PrepareResult beginReserve(
            TripOrder order,
            ComponentType type,
            List<ItemSelection> selections,
            Object offerSnapshot
    ) throws OrchestratorException {
        try {
            return transactionTemplate.execute(status -> {
                try {
                    String snapshotJson = toJson(offerSnapshot);
                    OrderComponent component = new OrderComponent(
                            type,
                            0L,
                            order.getCurrency(),
                            selections.get(0).offerId(),
                            snapshotJson
                    );

                    List<ComponentItem> initialItems = selections.stream()
                            .map(s -> new ComponentItem(
                                    null,
                                    s.direction(),
                                    s.offerId(),
                                    s.passengers(),
                                    ComponentStatus.PENDING,
                                    0L,
                                    order.getCurrency(),
                                    null
                            ))
                            .toList();
                    component.setItems(initialItems);

                    order.addComponent(component);
                    componentRepository.save(component);

                    ComponentAttempt attempt =
                            componentProcessor.startReserve(component.getId());

                    return new PrepareResult(component.getId(), attempt);
                } catch (OrchestratorException e) {
                    throw new CheckedFailure(e);
                }
            });
        } catch (CheckedFailure e) {
            throw e.orchestratorCause;
        }
    }

    /**
     * Фиксирует неуспешный результат резервирования в отдельной транзакции.
     */
    private void finishReserve(
            Long componentId,
            ComponentAttempt attempt,
            AttemptResult result,
            String externalBookingId,
            String reason
    ) throws OrchestratorException {
        try {
            transactionTemplate.executeWithoutResult(status -> {
                try {
                    componentProcessor.completeReserve(
                            componentId,
                            attempt,
                            result,
                            externalBookingId,
                            reason
                    );
                } catch (OrchestratorException e) {
                    throw new CheckedFailure(e);
                }
            });
        } catch (CheckedFailure e) {
            throw e.orchestratorCause;
        }
    }

    /**
     * Фиксирует успешное резервирование всех участков и пересчитывает стоимость заказа.
     */
    private void completeReserveSuccess(
            Long orderId,
            Long componentId,
            ComponentAttempt attempt,
            List<ReservedItem> reserved
    ) throws OrchestratorException {
        try {
            transactionTemplate.executeWithoutResult(status -> {
                try {
                    OrderComponent component = componentRepository.findById(componentId)
                            .orElseThrow(() -> new ComponentNotFoundException(componentId));

                    long totalPrice = 0L;
                    List<ComponentItem> updatedItems = new ArrayList<>();
                    long nextItemId = 1L;
                    for (ReservedItem r : reserved) {
                        totalPrice += r.price();
                        updatedItems.add(new ComponentItem(
                                nextItemId++,
                                r.selection().direction(),
                                r.selection().offerId(),
                                r.selection().passengers(),
                                ComponentStatus.RESERVED,
                                r.price(),
                                component.getCurrency(),
                                r.externalBookingId()
                        ));
                    }

                    component.setPrice(totalPrice);
                    component.setItems(updatedItems);
                    component.setDeadlineAt(
                            Instant.now().plus(HOLD_MINUTES, ChronoUnit.MINUTES)
                    );
                    componentRepository.save(component);

                    componentProcessor.completeReserve(
                            componentId,
                            attempt,
                            AttemptResult.SUCCESS,
                            reserved.isEmpty() ? null : reserved.get(0).externalBookingId(),
                            null
                    );

                    TripOrder managed = orderRepository.findWithComponentsById(orderId)
                            .orElseThrow(() -> new OrderNotFoundException(orderId));
                    managed.recalculateTotal();
                    orderRepository.save(managed);
                } catch (OrchestratorException e) {
                    throw new CheckedFailure(e);
                }
            });
        } catch (CheckedFailure e) {
            throw e.orchestratorCause;
        }
    }

    private void rollbackReserved(
            Long orderId,
            ComponentType type,
            List<ReservedItem> reserved
    ) {
        for (ReservedItem item : reserved) {
            try {
                CancelRequest cancelRequest = new CancelRequest(
                        orderId,
                        null,
                        item.externalBookingId(),
                        orderId + ":" + item.selection().offerId() + ":CANCEL"
                );
                supplierClient.cancel(type.name(), cancelRequest);
            } catch (Exception e) {
                // Лучшее, что можно сделать при неудачном откате — залогировать.
                // Компонент в итоге получит FAILED и потребует ручного вмешательства.
            }
        }
    }

    private void cancelPreviousIfNeeded(TripOrder order, ComponentType type)
            throws OrchestratorException {

        Optional<OrderComponent> previousOpt = order.activeComponents().stream()
                .filter(component -> component.getType() == type)
                .findFirst();

        if (previousOpt.isEmpty()) {
            return;
        }

        OrderComponent previous = previousOpt.get();
        ComponentStatus previousStatus = previous.getStatus();

        if (previousStatus == ComponentStatus.PENDING
                || previousStatus == ComponentStatus.FAILED
                || previousStatus == ComponentStatus.CANCELLED) {
            return;
        }

        if (previous.getExternalBookingId() == null
                && (previous.getItems() == null || previous.getItems().isEmpty())) {
            return;
        }

        ComponentAttempt cancelAttempt = beginCancel(previous.getId());

        try {
            if (previous.getItems() != null && !previous.getItems().isEmpty()) {
                for (ComponentItem item : previous.getItems()) {
                    if (item.externalBookingId() == null) {
                        continue;
                    }
                    CancelRequest cancelRequest = new CancelRequest(
                            order.getId(),
                            previous.getId(),
                            item.externalBookingId(),
                            order.getId() + ":" + previous.getId() + ":" + item.offerId() + ":CANCEL"
                    );
                    try {
                        supplierClient.cancel(type.name(), cancelRequest);
                    } catch (SupplierTimeoutException | SupplierException e) {
                        finishCancel(
                                previous.getId(),
                                cancelAttempt,
                                AttemptResult.TIMEOUT,
                                e.getMessage()
                        );
                        throw new SupplierUnavailableException(
                                "Не удалось отменить предыдущее предложение, попробуйте позже"
                        );
                    }
                }
            } else if (previous.getExternalBookingId() != null) {
                CancelRequest cancelRequest = new CancelRequest(
                        order.getId(),
                        previous.getId(),
                        previous.getExternalBookingId(),
                        order.getId() + ":" + previous.getId() + ":CANCEL"
                );
                try {
                    supplierClient.cancel(type.name(), cancelRequest);
                } catch (SupplierTimeoutException | SupplierException e) {
                    finishCancel(
                            previous.getId(),
                            cancelAttempt,
                            AttemptResult.TIMEOUT,
                            e.getMessage()
                    );
                    throw new SupplierUnavailableException(
                            "Не удалось отменить предыдущее предложение, попробуйте позже"
                    );
                }
            }

            finishCancel(previous.getId(), cancelAttempt, AttemptResult.SUCCESS, null);
            recalculateTotal(order.getId());
        } catch (OrchestratorException e) {
            throw e;
        }
    }

    private ComponentAttempt beginCancel(Long componentId) throws OrchestratorException {
        try {
            return transactionTemplate.execute(status -> {
                try {
                    return componentProcessor.startCancel(componentId);
                } catch (OrchestratorException e) {
                    throw new CheckedFailure(e);
                }
            });
        } catch (CheckedFailure e) {
            throw e.orchestratorCause;
        }
    }

    private void finishCancel(
            Long componentId,
            ComponentAttempt attempt,
            AttemptResult result,
            String reason
    ) throws OrchestratorException {
        try {
            transactionTemplate.executeWithoutResult(status -> {
                try {
                    componentProcessor.completeCancel(componentId, attempt, result, reason);
                } catch (OrchestratorException e) {
                    throw new CheckedFailure(e);
                }
            });
        } catch (CheckedFailure e) {
            throw e.orchestratorCause;
        }
    }

    private void recalculateTotal(Long orderId) throws OrchestratorException {
        try {
            transactionTemplate.executeWithoutResult(status -> {
                try {
                    TripOrder managed = orderRepository.findWithComponentsById(orderId)
                            .orElseThrow(() -> new OrderNotFoundException(orderId));
                    managed.recalculateTotal();
                    orderRepository.save(managed);
                } catch (OrchestratorException e) {
                    throw new CheckedFailure(e);
                }
            });
        } catch (CheckedFailure e) {
            throw e.orchestratorCause;
        }
    }

    private String toJson(Object offerSnapshot) throws OrchestratorException {
        if (offerSnapshot == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(offerSnapshot);
        } catch (JsonProcessingException e) {
            throw new InvalidRequestException("Некорректный снимок предложения");
        }
    }

    private record PrepareResult(Long componentId, ComponentAttempt attempt) {
    }

    private record ItemSelection(String direction, String offerId, int passengers) {
    }

    private record ReservedItem(ItemSelection selection, String externalBookingId, long price) {
    }

    /**
     * Обёртка для проброса checked {@link OrchestratorException} через лямбды
     * {@link TransactionTemplate}, которые допускают только unchecked-исключения.
     */
    private static final class CheckedFailure extends RuntimeException {
        private final transient OrchestratorException orchestratorCause;

        private CheckedFailure(OrchestratorException cause) {
            super(cause);
            this.orchestratorCause = cause;
        }
    }
}
