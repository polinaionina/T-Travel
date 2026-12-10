package ru.ttravel.orchestrator.domain.exceptions;

/**
 * Поставщик временно недоступен (HTTP 503).
 */
public class SupplierUnavailableException extends OrchestratorException {

    public SupplierUnavailableException(String message) {
        super("SUPPLIER_UNAVAILABLE", message);
    }
}
