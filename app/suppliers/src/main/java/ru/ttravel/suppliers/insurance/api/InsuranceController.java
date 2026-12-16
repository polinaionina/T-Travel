package ru.ttravel.suppliers.insurance.api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import ru.ttravel.contracts.offer.OfferResponse;
import ru.ttravel.contracts.supplier.models.SupplierError;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.BookingStatusRequest;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.request.OffersRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.BookingStatusResponse;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.suppliers.insurance.service.InsuranceService;
import ru.ttravel.suppliers.sim.FaultSimulator;
import ru.ttravel.suppliers.sim.SupplierFaultException;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/insurance")
public class InsuranceController {

    private static final String SUPPLIER = "insurance";

    private final InsuranceService service;
    private final FaultSimulator faultSimulator;

    public InsuranceController(InsuranceService service, FaultSimulator faultSimulator) {
        this.service = service;
        this.faultSimulator = faultSimulator;
    }

    @GetMapping("/offers")
    public OfferResponse offers(
            @RequestParam LocalDate dateFrom,
            @RequestParam LocalDate dateTo,
            @RequestParam(required = false, defaultValue = "1") Integer passengers,
            @RequestParam(required = false) String activityCode,
            @RequestParam(required = false) List<String> optionCodes
    ) {
        faultSimulator.check(SUPPLIER);
        return service.offers(new OffersRequest(
                "INSURANCE",
                null,
                null,
                null,
                dateFrom,
                dateTo,
                passengers,
                activityCode,
                optionCodes
        ));
    }

    @GetMapping("/catalog")
    public InsuranceService.CatalogResponse catalog() {
        return service.catalog();
    }

    @PostMapping("/reserve")
    public ResponseEntity<ReserveResponse> reserve(@RequestBody ReserveRequest request) {
        faultSimulator.check(SUPPLIER);
        ReserveResponse response = service.reserve(request);
        return ResponseEntity.status(httpStatus(response.operationStatus(), response.error())).body(response);
    }

    @PostMapping("/confirm/{id}")
    public ResponseEntity<ConfirmResponse> confirm(
            @PathVariable String id,
            @RequestBody ConfirmRequest request
    ) {
        faultSimulator.check(SUPPLIER);
        ConfirmResponse response = service.confirm(request);
        return ResponseEntity.status(httpStatus(response.status(), response.error())).body(response);
    }

    @PostMapping("/cancel/{id}")
    public ResponseEntity<CancelResponse> cancel(
            @PathVariable String id,
            @RequestBody CancelRequest request
    ) {
        faultSimulator.check(SUPPLIER);
        CancelResponse response = service.cancel(request);
        return ResponseEntity.status(httpStatus(response.status(), response.error())).body(response);
    }

    @GetMapping("/status/{id}")
    public BookingStatusResponse status(@PathVariable String id) {
        faultSimulator.check(SUPPLIER);
        return service.status(new BookingStatusRequest(null, null, id, null));
    }

    @GetMapping("/status")
    public BookingStatusResponse statusByRequestId(@RequestParam String requestId) {
        faultSimulator.check(SUPPLIER);
        return service.statusByRequestId(requestId);
    }

    @ExceptionHandler(SupplierFaultException.class)
    public ResponseEntity<SupplierError> handleFault(SupplierFaultException e) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new SupplierError("SUPPLIER_UNAVAILABLE", e.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<SupplierError> handleIllegalArgument(IllegalArgumentException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new SupplierError("VALIDATION_ERROR", e.getMessage()));
    }

    private HttpStatus httpStatus(SupplierOperationStatus status, SupplierError error) {
        if (status == SupplierOperationStatus.SUCCESS) {
            return HttpStatus.OK;
        }
        if (error == null) {
            return HttpStatus.INTERNAL_SERVER_ERROR;
        }
        return switch (error.code()) {
            case "INVALID_REQUEST" -> HttpStatus.BAD_REQUEST;
            case "BOOKING_NOT_FOUND" -> HttpStatus.NOT_FOUND;
            case "OFFER_UNAVAILABLE",
                 "INVALID_STATE" -> HttpStatus.CONFLICT;
            case "SUPPLIER_UNAVAILABLE" -> HttpStatus.SERVICE_UNAVAILABLE;
            default -> HttpStatus.INTERNAL_SERVER_ERROR;
        };
    }
}
