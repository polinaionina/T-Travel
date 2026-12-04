package ru.ttravel.orchestrator.providers.exceptions;

public class SupplierException extends RuntimeException {

    public SupplierException(String message, Throwable cause) {
        super(message, cause);
    }

    public SupplierException(String message) {
        super(message);
    }
}
