package ru.ttravel.orchestrator.booking;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.models.AttemptOperation;
import ru.ttravel.orchestrator.domain.repositories.ComponentAttemptRepository;

import java.util.List;

/**
 * Периодически запускает обработку незавершённых попыток отмены (компенсации).
 * <p>
 * Сама обработка выполняется в {@link CompensationAttemptProcessor}, чтобы
 * {@code @Async}/{@code @Transactional} работали через прокси.
 */
@Component
public class CompensationWorker {

    private static final Logger log = LoggerFactory.getLogger(CompensationWorker.class);

    private final ComponentAttemptRepository attemptRepository;
    private final CompensationAttemptProcessor compensationAttemptProcessor;

    public CompensationWorker(
            ComponentAttemptRepository attemptRepository,
            CompensationAttemptProcessor compensationAttemptProcessor
    ) {
        this.attemptRepository = attemptRepository;
        this.compensationAttemptProcessor = compensationAttemptProcessor;
    }

    @Scheduled(fixedDelay = 5_000)
    public void processPendingCancellations() {
        List<ComponentAttempt> pending = attemptRepository
                .findByOperationAndResultIsNull(AttemptOperation.CANCEL);

        for (ComponentAttempt attempt : pending) {
            try {
                compensationAttemptProcessor.process(attempt.getId());
            } catch (RuntimeException e) {
                log.error("Failed to schedule cancel attempt: attemptId={}", attempt.getId(), e);
            }
        }
    }
}
