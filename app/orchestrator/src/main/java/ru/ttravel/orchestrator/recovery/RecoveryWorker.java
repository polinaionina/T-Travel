package ru.ttravel.orchestrator.recovery;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import ru.ttravel.orchestrator.booking.BookingService;
import ru.ttravel.orchestrator.booking.CompensationService;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.payment.PaymentService;

import java.util.List;

@Component
public class RecoveryWorker {

    private static final Logger log = LoggerFactory.getLogger(RecoveryWorker.class);

    private final RecoveryService recoveryService;
    private final BookingService bookingService;
    private final CompensationService compensationService;
    private final PaymentService paymentService;

    public RecoveryWorker(
            RecoveryService recoveryService,
            BookingService bookingService,
            CompensationService compensationService,
            PaymentService paymentService
    ) {
        this.recoveryService = recoveryService;
        this.bookingService = bookingService;
        this.compensationService = compensationService;
        this.paymentService = paymentService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        log.info("Running startup recovery");
        recover();
    }

    @Scheduled(fixedDelay = 60_000)
    public void scheduledRecovery() {
        recover();
    }

    private void recover() {
        List<TripOrder> orders = recoveryService.findOrdersForRecovery();

        for (TripOrder order : orders) {
            try {
                switch (order.getStatus()) {
                    case CONFIRMING -> bookingService.startBooking(
                            order.getId(),
                            order.getUserId()
                    );
                    case CANCELLING -> compensationService.startCompensation(
                            order.getId(),
                            order.getUserId()
                    );
                    case PAYMENT_PENDING -> paymentService.processPayment(order.getId());
                    default -> log.debug("No recovery action for status: {}", order.getStatus());
                }
            } catch (OrchestratorException e) {
                log.error("Recovery failed for orderId={}", order.getId(), e);
            }
        }
    }
}
