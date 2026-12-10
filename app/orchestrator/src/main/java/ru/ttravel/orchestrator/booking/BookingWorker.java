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
 * Периодически запускает обработку незавершённых попыток подтверждения.
 * <p>
 * Сама обработка выполняется в {@link ConfirmAttemptProcessor}, чтобы
 * {@code @Async}/{@code @Transactional} работали через прокси.
 */
@Component
public class BookingWorker {

    private static final Logger log = LoggerFactory.getLogger(BookingWorker.class);

    private final ComponentAttemptRepository attemptRepository;
    private final ConfirmAttemptProcessor confirmAttemptProcessor;

    public BookingWorker(
            ComponentAttemptRepository attemptRepository,
            ConfirmAttemptProcessor confirmAttemptProcessor
    ) {
        this.attemptRepository = attemptRepository;
        this.confirmAttemptProcessor = confirmAttemptProcessor;
    }

    @Scheduled(fixedDelay = 5_000)
    public void processPendingConfirmations() {
        List<ComponentAttempt> pending = attemptRepository
                .findByOperationAndResultIsNull(AttemptOperation.CONFIRM);

        for (ComponentAttempt attempt : pending) {
            try {
                confirmAttemptProcessor.process(attempt.getId());
            } catch (RuntimeException e) {
                log.error("Failed to schedule confirm attempt: attemptId={}", attempt.getId(), e);
            }
        }
    }
}
