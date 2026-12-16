package ru.ttravel.orchestrator.api.exception;

import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import ru.ttravel.contracts.supplier.models.SupplierError;
import ru.ttravel.orchestrator.domain.exceptions.*;
import ru.ttravel.orchestrator.providers.exceptions.SupplierRejectedException;

import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(OrderNotFoundException.class)
    public ResponseEntity<ApiError> handleOrderNotFound(Exception ex) {
        return error(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", ex.getMessage());
    }

    @ExceptionHandler(NotificationNotFoundException.class)
    public ResponseEntity<ApiError> handleNotificationNotFound(Exception ex) {
        return error(HttpStatus.NOT_FOUND, "NOTIFICATION_NOT_FOUND", ex.getMessage());
    }

    @ExceptionHandler(ComponentNotFoundException.class)
    public ResponseEntity<ApiError> handleComponentNotFound(Exception ex) {
        return error(HttpStatus.NOT_FOUND, "COMPONENT_NOT_FOUND", ex.getMessage());
    }

    @ExceptionHandler(InvalidStatusTransitionException.class)
    public ResponseEntity<ApiError> handleInvalidTransition(Exception ex) {
        return error(HttpStatus.CONFLICT, "INVALID_STATUS_TRANSITION", ex.getMessage());
    }

    @ExceptionHandler(ConcurrentOrderModificationException.class)
    public ResponseEntity<ApiError> handleConcurrentModification(Exception ex) {
        return error(HttpStatus.CONFLICT, "CONCURRENT_MODIFICATION", ex.getMessage());
    }

    @ExceptionHandler(OfferUnavailableException.class)
    public ResponseEntity<ApiError> handleOfferUnavailable(Exception ex) {
        return error(HttpStatus.CONFLICT, "OFFER_UNAVAILABLE", ex.getMessage());
    }

    @ExceptionHandler(SupplierUnavailableException.class)
    public ResponseEntity<ApiError> handleSupplierUnavailable(Exception ex) {
        return error(HttpStatus.SERVICE_UNAVAILABLE, "SUPPLIER_UNAVAILABLE", ex.getMessage());
    }

    @ExceptionHandler(SupplierRejectedException.class)
    public ResponseEntity<ApiError> handleSupplierRejected(SupplierRejectedException ex) {
        SupplierError supplierError = ex.getSupplierError();
        String code = supplierError != null ? supplierError.code() : "SUPPLIER_ERROR";

        HttpStatus status = switch (code) {
            case "INVALID_REQUEST" -> HttpStatus.BAD_REQUEST;
            case "BOOKING_NOT_FOUND" -> HttpStatus.NOT_FOUND;
            case "OFFER_UNAVAILABLE", "INVALID_STATE" -> HttpStatus.CONFLICT;
            default -> HttpStatus.CONFLICT;
        };

        String apiCode = switch (code) {
            case "OFFER_UNAVAILABLE" -> "OFFER_UNAVAILABLE";
            case "INVALID_STATE" -> "INVALID_STATUS_TRANSITION";
            case "BOOKING_NOT_FOUND" -> "COMPONENT_NOT_FOUND";
            default -> "CONFLICT";
        };

        return error(status, apiCode, ex.getMessage());
    }

    @ExceptionHandler(InvalidRequestException.class)
    public ResponseEntity<ApiError> handleInvalidRequest(Exception ex) {
        return error(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
        var fieldError = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .findFirst()
                .orElse(null);

        if (fieldError == null) {
            return error(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Некорректные параметры запроса", null);
        }

        return error(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                fieldError.getDefaultMessage(),
                fieldError.getField()
        );
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiError> handleTypeMismatch(
            MethodArgumentTypeMismatchException ex
    ) {
        return error(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                "Некорректное значение параметра: " + ex.getName()
        );
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<ApiError> handleOptimisticLock(Exception ex) {
        return error(
                HttpStatus.CONFLICT,
                "CONCURRENT_MODIFICATION",
                "Заказ был изменён параллельно. Обновите данные и повторите запрос"
        );
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> handleConstraintViolation(Exception ex) {
        return error(
                HttpStatus.CONFLICT,
                "CONCURRENT_MODIFICATION",
                "Конфликт при сохранении данных"
        );
    }

    @ExceptionHandler(OrchestratorException.class)
    public ResponseEntity<ApiError> handleOrchestratorException(Exception ex) {
        log.error("Orchestrator exception: {}", ex.getMessage(), ex);
        return error(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_ERROR",
                ex.getMessage()
        );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleUnexpected(Exception ex) {
        log.error("Unexpected exception during request processing", ex);
        return error(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_ERROR",
                "Внутренняя ошибка сервера"
        );
    }

    private ResponseEntity<ApiError> error(
            HttpStatus status,
            String code,
            String message
    ) {
        return error(status, code, message, null);
    }

    private ResponseEntity<ApiError> error(
            HttpStatus status,
            String code,
            String message,
            String field
    ) {
        return ResponseEntity.status(status).body(
                new ApiError(
                        code,
                        message == null ? status.getReasonPhrase() : message,
                        field,
                        Instant.now()
                )
        );
    }

    public record ApiError(
            String code,
            String message,
            String field,
            Instant timestamp
    ) {}
}