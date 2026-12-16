package ru.ttravel.orchestrator.api.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import ru.ttravel.contracts.offer.OfferResponse;
import ru.ttravel.contracts.offer.OfferType;
import ru.ttravel.orchestrator.providers.SupplierClient;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/offers")
public class OfferController {

    private final SupplierClient supplierClient;

    public OfferController(SupplierClient supplierClient) {
        this.supplierClient = supplierClient;
    }

    /**
     * Поиск предложений поставщиков.
     * <p>
     * Для MVP реализован поиск только перелётов; остальные типы вернут пустой список.
     */
    @GetMapping
    public OfferResponse search(
            @RequestParam String type,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) LocalDate dateFrom,
            @RequestParam(required = false) LocalDate dateTo,
            @RequestParam(required = false, defaultValue = "1") Integer passengers,
            @RequestParam(required = false) String activityCode,
            @RequestParam(required = false) List<String> optionCodes
    ) {
        OfferType offerType = OfferType.valueOf(type);

        return supplierClient.offers(new ru.ttravel.contracts.supplier.request.OffersRequest(
                offerType.name(),
                from,
                to,
                city,
                dateFrom,
                dateTo,
                passengers,
                activityCode,
                optionCodes
        ));
    }
}
