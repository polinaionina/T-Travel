package ru.ttravel.orchestrator.domain.exceptions;

/**
 * Выбранное предложение больше недоступно (HTTP 409).
 */
public class OfferUnavailableException extends OrchestratorException {

    public OfferUnavailableException(String message) {
        super("OFFER_UNAVAILABLE", message);
    }
}
