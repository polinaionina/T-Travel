package ru.ttravel.orchestrator.providers.exceptions;

import ru.ttravel.contracts.supplier.models.SupplierError;

public class SupplierRejectedException extends RuntimeException {

    private final SupplierError supplierError;

    public SupplierRejectedException(SupplierError supplierError) {
        super(supplierError != null ? supplierError.message() : "Supplier rejected request");
        this.supplierError = supplierError;
    }

    public SupplierError getSupplierError() {
        return supplierError;
    }
}
