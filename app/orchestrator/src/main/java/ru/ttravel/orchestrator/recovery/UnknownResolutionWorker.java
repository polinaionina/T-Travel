package ru.ttravel.orchestrator.recovery;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import ru.ttravel.orchestrator.domain.data.OrderComponent;
import ru.ttravel.orchestrator.domain.models.ComponentStatus;
import ru.ttravel.orchestrator.domain.repositories.OrderComponentRepository;

import java.util.List;

/**
 * Периодически запускает разрешение компонентов в состоянии {@code UNKNOWN}.
 * <p>
 * Сама обработка выполняется в {@link UnknownResolutionProcessor}, чтобы
 * {@code @Async}/{@code @Transactional} работали через прокси.
 */
@Component
public class UnknownResolutionWorker {

    private static final Logger log = LoggerFactory.getLogger(UnknownResolutionWorker.class);

    private final OrderComponentRepository componentRepository;
    private final UnknownResolutionProcessor unknownResolutionProcessor;

    public UnknownResolutionWorker(
            OrderComponentRepository componentRepository,
            UnknownResolutionProcessor unknownResolutionProcessor
    ) {
        this.componentRepository = componentRepository;
        this.unknownResolutionProcessor = unknownResolutionProcessor;
    }

    @Scheduled(fixedDelay = 10_000)
    public void resolveUnknownComponents() {
        List<OrderComponent> unknown = componentRepository
                .findByStatusIn(List.of(ComponentStatus.UNKNOWN));

        for (OrderComponent component : unknown) {
            try {
                unknownResolutionProcessor.resolve(component.getId());
            } catch (RuntimeException e) {
                log.error("Failed to schedule UNKNOWN resolution: componentId={}",
                        component.getId(), e);
            }
        }
    }
}
