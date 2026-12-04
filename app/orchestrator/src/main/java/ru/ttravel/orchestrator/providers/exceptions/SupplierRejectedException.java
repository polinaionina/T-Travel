package ru.ttravel.orchestrator.providers.exceptions;

public class SupplierRejectedException extends RuntimeException {

    public SupplierRejectedException(String message) {
        super(message);
    }
}