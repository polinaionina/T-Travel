package ru.ttravel.suppliers.sim;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FaultSimulatorTest {

    private final FaultSimulator simulator = new FaultSimulator();

    @Test
    void okModeDoesNothing() {
        simulator.setFault("airline", new FaultSimulator.FaultSettings(FaultSimulator.Mode.OK, 1.0, 0));
        simulator.check("airline");
        assertThat(simulator.getChangedPrice("airline", 1000L)).isEmpty();
    }

    @Test
    void failModeThrows() {
        simulator.setFault("airline", new FaultSimulator.FaultSettings(FaultSimulator.Mode.FAIL, 1.0, 0));
        assertThatThrownBy(() -> simulator.check("airline"))
                .isInstanceOf(SupplierFaultException.class);
    }

    @Test
    void priceChangeReturnsHigherPrice() {
        simulator.setFault("airline", new FaultSimulator.FaultSettings(FaultSimulator.Mode.PRICE_CHANGE, 1.0, 0));
        assertThat(simulator.getChangedPrice("airline", 1000L)).hasValue(1100L);
        assertThat(simulator.getChangedPrice("airline", 5L)).hasValue(6L);
    }

    @Test
    void priceChangeDoesNotThrowOnCheck() {
        simulator.setFault("airline", new FaultSimulator.FaultSettings(FaultSimulator.Mode.PRICE_CHANGE, 1.0, 0));
        simulator.check("airline");
    }

    @Test
    void successButTimeoutDoesNotThrow() {
        simulator.setFault("airline", new FaultSimulator.FaultSettings(FaultSimulator.Mode.SUCCESS_BUT_TIMEOUT, 1.0, 0));
        simulator.check("airline");
    }
}
