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

        if (fault.mode() == Mode.OK) {
            return;
        }

        if (fault.rate() < 1.0 && Math.random() > fault.rate()) {
            return;
        }

        if (fault.mode() == Mode.LATENCY && fault.delayMs() > 0) {
            try {
                Thread.sleep(fault.delayMs());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return;
        }

        if (fault.mode() == Mode.FAIL
                || fault.mode() == Mode.PRICE_CHANGE
                || fault.mode() == Mode.SUCCESS_BUT_TIMEOUT) {
            throw new SupplierFaultException(
                    "Fault simulation enabled for supplier: " + supplier
                            + " mode=" + fault.mode()
            );
        }
    }
}
