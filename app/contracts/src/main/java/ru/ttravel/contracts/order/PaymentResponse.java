package ru.ttravel.contracts.order;

public record PaymentResponse(
        String paymentId,
        String paymentUrl,
        String status
) {}
