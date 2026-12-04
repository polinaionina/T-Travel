package ru.ttravel.orchestrator.providers;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import ru.ttravel.contracts.supplier.request.BookingStatusRequest;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.BookingStatusResponse;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.orchestrator.providers.exceptions.SupplierException;

@Component
public class HttpSupplierClient implements SupplierClient {

    private final RestClient restClient;

    public HttpSupplierClient(
            RestClient.Builder builder,
            @Value("${suppliers.url:http://localhost:8085}") String suppliersUrl
    ) {
        this.restClient = builder
                .baseUrl(suppliersUrl)
                .build();
    }

    @Override
    public ReserveResponse reserve(ReserveRequest request) {
        return post("/airline/reserve", request, ReserveResponse.class);
    }

    @Override
    public ConfirmResponse confirm(ConfirmRequest request) {
        return post("/airline/confirm", request, ConfirmResponse.class);
    }

    @Override
    public CancelResponse cancel(CancelRequest request) {
        return post("/airline/cancel", request, CancelResponse.class);
    }

    @Override
    public BookingStatusResponse status(BookingStatusRequest request) {
        return post("/airline/status", request, BookingStatusResponse.class);
    }

    private <T> T post(String path, Object request, Class<T> responseType) {
        try {
            return restClient.post()
                    .uri(path)
                    .body(request)
                    .retrieve()
                    .body(responseType);
        } catch (RestClientException e) {
            throw new SupplierException(
                    "Error calling supplier endpoint " + path,
                    e
            );
        }
    }
}
