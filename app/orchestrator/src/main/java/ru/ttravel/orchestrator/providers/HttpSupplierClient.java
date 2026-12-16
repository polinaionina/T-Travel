package ru.ttravel.orchestrator.providers;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import ru.ttravel.contracts.offer.OfferResponse;
import ru.ttravel.contracts.supplier.models.SupplierError;
import ru.ttravel.contracts.supplier.request.BookingStatusRequest;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.request.OffersRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.BookingStatusResponse;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.orchestrator.providers.exceptions.SupplierException;
import ru.ttravel.orchestrator.providers.exceptions.SupplierRejectedException;
import ru.ttravel.orchestrator.providers.exceptions.SupplierTimeoutException;

import java.net.SocketTimeoutException;
import java.util.Map;

@Component
public class HttpSupplierClient implements SupplierClient {

    private static final Map<String, String> TYPE_TO_PREFIX = Map.of(
            "FLIGHT", "/airline",
            "HOTEL", "/hotel",
            "INSURANCE", "/insurance",
            "TRANSFER", "/transfer"
    );

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public HttpSupplierClient(
            RestClient.Builder builder,
            ObjectMapper objectMapper,
            @Value("${suppliers.url:http://localhost:8081}") String suppliersUrl
    ) {
        this.restClient = builder
                .baseUrl(suppliersUrl)
                .build();
        this.objectMapper = objectMapper;
    }

    @Override
    public OfferResponse offers(OffersRequest request) {
        String type = request.type();
        String prefix = prefixFor(type);

        return restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path(prefix + "/offers")
                        .queryParamIfPresent("from", java.util.Optional.ofNullable(request.from()))
                        .queryParamIfPresent("to", java.util.Optional.ofNullable(request.to()))
                        .queryParamIfPresent("city", java.util.Optional.ofNullable(request.city()))
                        .queryParamIfPresent("dateFrom", java.util.Optional.ofNullable(request.dateFrom()))
                        .queryParamIfPresent("dateTo", java.util.Optional.ofNullable(request.dateTo()))
                        .queryParamIfPresent("passengers", java.util.Optional.ofNullable(request.passengers()))
                        .build())
                .retrieve()
                .body(OfferResponse.class);
    }

    @Override
    public ReserveResponse reserve(String componentType, ReserveRequest request) {
        String prefix = prefixFor(componentType);
        String idempotencyKey = request.requestId();

        return post(prefix + "/reserve", request, ReserveResponse.class, idempotencyKey);
    }

    @Override
    public ConfirmResponse confirm(String componentType, ConfirmRequest request) {
        String prefix = prefixFor(componentType);
        String path = prefix + "/confirm/{id}";
        return post(path, request.externalBookingId(), request, ConfirmResponse.class, null);
    }

    @Override
    public CancelResponse cancel(String componentType, CancelRequest request) {
        String prefix = prefixFor(componentType);
        String path = prefix + "/cancel/{id}";
        return post(path, request.externalBookingId(), request, CancelResponse.class, null);
    }

    @Override
    public BookingStatusResponse status(String componentType, BookingStatusRequest request) {
        String prefix = prefixFor(componentType);
        String path = prefix + "/status/{id}";
        return get(path, request.externalBookingId(), BookingStatusResponse.class);
    }

    @Override
    public BookingStatusResponse statusByRequestId(String componentType, String requestId) {
        String prefix = prefixFor(componentType);
        String path = prefix + "/status";
        return getWithQueryParam(path, "requestId", requestId, BookingStatusResponse.class);
    }

    private <T> T post(String path, Object request, Class<T> responseType, String idempotencyKey) {
        return post(path, null, request, responseType, idempotencyKey);
    }

    private <T> T post(String path, String pathVariable, Object request, Class<T> responseType, String idempotencyKey) {
        try {
            var requestSpec = restClient.post()
                    .uri(path, pathVariable != null ? pathVariable : "")
                    .body(request);

            if (idempotencyKey != null && !idempotencyKey.isBlank()) {
                requestSpec.header("Idempotency-Key", idempotencyKey);
            }

            return requestSpec.retrieve()
                    .body(responseType);
        } catch (ResourceAccessException e) {
            if (e.getCause() instanceof SocketTimeoutException) {
                throw new SupplierTimeoutException("Supplier request timed out: " + path, e);
            }
            throw new SupplierTimeoutException("Supplier unavailable: " + path, e);
        } catch (RestClientResponseException e) {
            HttpStatusCode status = e.getStatusCode();
            SupplierError error = parseError(e.getResponseBodyAsString());

            if (status.is5xxServerError() || status.value() == 503) {
                throw new SupplierTimeoutException(
                        "Supplier returned error status " + status.value() + " for " + path,
                        e
                );
            }

            throw new SupplierRejectedException(error != null
                    ? error
                    : new SupplierError("SUPPLIER_ERROR", "Supplier returned status " + status.value())
            );
        } catch (RestClientException e) {
            throw new SupplierException("Error calling supplier endpoint " + path, e);
        }
    }

    private <T> T get(String path, String pathVariable, Class<T> responseType) {
        return executeGet(path, pathVariable, null, null, responseType);
    }

    private <T> T getWithQueryParam(String path, String paramName, String paramValue, Class<T> responseType) {
        return executeGet(path, "", paramName, paramValue, responseType);
    }

    private <T> T executeGet(String path, String pathVariable, String paramName, String paramValue, Class<T> responseType) {
        try {
            var uriSpec = restClient.get()
                    .uri(uriBuilder -> {
                        var builder = uriBuilder.path(path);
                        if (paramName != null && paramValue != null) {
                            builder.queryParam(paramName, paramValue);
                        }
                        return builder.build(pathVariable != null ? pathVariable : "");
                    });
            return uriSpec.retrieve()
                    .body(responseType);
        } catch (ResourceAccessException e) {
            if (e.getCause() instanceof SocketTimeoutException) {
                throw new SupplierTimeoutException("Supplier request timed out: " + path, e);
            }
            throw new SupplierTimeoutException("Supplier unavailable: " + path, e);
        } catch (RestClientResponseException e) {
            HttpStatusCode status = e.getStatusCode();
            SupplierError error = parseError(e.getResponseBodyAsString());

            if (status.is5xxServerError() || status.value() == 503) {
                throw new SupplierTimeoutException(
                        "Supplier returned error status " + status.value() + " for " + path,
                        e
                );
            }

            throw new SupplierRejectedException(error != null
                    ? error
                    : new SupplierError("SUPPLIER_ERROR", "Supplier returned status " + status.value())
            );
        } catch (RestClientException e) {
            throw new SupplierException("Error calling supplier endpoint " + path, e);
        }
    }

    private String prefixFor(String componentType) {
        if (componentType == null) {
            throw new SupplierException("Cannot determine supplier prefix for null component type");
        }
        String prefix = TYPE_TO_PREFIX.get(componentType.toUpperCase());
        if (prefix == null) {
            throw new SupplierException("Unknown component type: " + componentType);
        }
        return prefix;
    }

    private SupplierError parseError(String body) {
        if (body == null || body.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readValue(body, SupplierError.class);
        } catch (Exception e) {
            return null;
        }
    }
}
