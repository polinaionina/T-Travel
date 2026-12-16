package ru.ttravel.suppliers.sim;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class FaultSimulator {

    public enum Mode {
        OK,
        FAIL,
        LATENCY,
        PRICE_CHANGE,
        SUCCESS_BUT_TIMEOUT
    }

    public record FaultSettings(
            Mode mode,
            double rate,
            long delayMs
    ) {}

    private final Map<String, FaultSettings> settings = new ConcurrentHashMap<>();

    public void setFault(String supplier, FaultSettings fault) {
        settings.put(supplier.toLowerCase(), fault);
    }

    public FaultSettings getFault(String supplier) {
        return settings.getOrDefault(supplier.toLowerCase(),
                new FaultSettings(Mode.OK, 0.0, 0));
    }

    public void clearFault(String supplier) {
        settings.remove(supplier.toLowerCase());
    }

    public void check(String supplier) throws SupplierFaultException {
        FaultSettings fault = getFault(supplier);

        if (fault.mode() == Mode.OK || fault.mode() == Mode.PRICE_CHANGE) {
            return;
        }

        if (!shouldApply(fault)) {
            return;
        }

        if (fault.mode() == Mode.LATENCY || fault.mode() == Mode.SUCCESS_BUT_TIMEOUT) {
            sleep(fault.delayMs());
            return;
        }

        if (fault.mode() == Mode.FAIL) {
            throw new SupplierFaultException(
                    "Fault simulation enabled for supplier: " + supplier
                            + " mode=" + fault.mode()
            );
        }
    }

    /**
     * Возвращает новую цену, если активен режим PRICE_CHANGE.
     * Цена повышается на 10% (минимум на 1 копейку).
     */
    public java.util.Optional<Long> getChangedPrice(String supplier, long originalPrice) {
        FaultSettings fault = getFault(supplier);
        if (fault.mode() != Mode.PRICE_CHANGE || !shouldApply(fault)) {
            return java.util.Optional.empty();
        }
        long delta = Math.max(1, originalPrice / 10);
        return java.util.Optional.of(originalPrice + delta);
    }

    private boolean shouldApply(FaultSettings fault) {
        return fault.rate() >= 1.0 || Math.random() <= fault.rate();
    }

    private void sleep(long delayMs) {
        if (delayMs <= 0) {
            return;
        }
        try {
            Thread.sleep(delayMs);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
