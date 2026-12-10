package ru.ttravel.suppliers.sim;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/sim/faults")
public class FaultSimulationController {

    private final FaultSimulator faultSimulator;

    public FaultSimulationController(FaultSimulator faultSimulator) {
        this.faultSimulator = faultSimulator;
    }

    @PostMapping("/{supplier}")
    public ResponseEntity<Map<String, Object>> setFault(
            @PathVariable String supplier,
            @RequestBody FaultRequest request
    ) {
        faultSimulator.setFault(supplier, new FaultSimulator.FaultSettings(
                FaultSimulator.Mode.valueOf(request.mode().toUpperCase()),
                request.rate(),
                request.delayMs()
        ));
        return ResponseEntity.ok(currentSettings(supplier));
    }

    @GetMapping("/{supplier}")
    public ResponseEntity<Map<String, Object>> getFault(@PathVariable String supplier) {
        return ResponseEntity.ok(currentSettings(supplier));
    }

    @DeleteMapping("/{supplier}")
    public ResponseEntity<Void> clearFault(@PathVariable String supplier) {
        faultSimulator.clearFault(supplier);
        return ResponseEntity.noContent().build();
    }

    private Map<String, Object> currentSettings(String supplier) {
        FaultSimulator.FaultSettings settings = faultSimulator.getFault(supplier);
        return Map.of(
                "supplier", supplier,
                "mode", settings.mode(),
                "rate", settings.rate(),
                "delayMs", settings.delayMs()
        );
    }

    public record FaultRequest(
            String mode,
            double rate,
            long delayMs
    ) {}
}
