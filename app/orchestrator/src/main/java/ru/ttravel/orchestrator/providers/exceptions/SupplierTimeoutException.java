package ru.ttravel.orchestrator.providers.exceptions;

public class SupplierTimeoutException extends RuntimeException {

    public SupplierTimeoutException(String message) {
        super(message);
    }

    public SupplierTimeoutException(String message, Throwable cause) {
        super(message, cause);
    }
}