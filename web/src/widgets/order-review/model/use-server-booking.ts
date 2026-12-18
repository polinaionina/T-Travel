import { useEffect, useState } from 'react';

import {
    confirmCheckoutOrder,
    OrderError,
    readCheckoutOrder,
    resolveOrderDraft,
} from '../../../entities/order';
import { matchesCheckoutOffer } from '../../../entities/order/api/order-checkout';
import type { CheckoutPriceApproval } from '../../../entities/order/api/order-checkout';
import { subscribeOrderEvents } from '../../../entities/order/api/order-events';
import type { CheckoutOrder, OrderComponentType } from '../../../entities/order';
import type { ReviewBooking } from './review';

export function useServerBooking(booking: ReviewBooking): {
    order?: CheckoutOrder;
    loading: boolean;
    submitting: boolean;
    error?: string;
    unavailable?: OrderComponentType;
    supplierFailure?: { componentType?: OrderComponentType; checking?: boolean };
    acceptPrice: (approval: CheckoutPriceApproval) => void;
    reload: () => void;
} {
    // OrderReview is keyed by the draft and the selected offers.
    const [checkout] = useState(booking.checkout);
    const [order, setOrder] = useState<CheckoutOrder>();
    const [error, setError] = useState<string>();
    const [unavailable, setUnavailable] = useState<OrderComponentType>();
    const [supplierFailure, setSupplierFailure] = useState<{
        componentType?: OrderComponentType;
        checking?: boolean;
    }>();
    const [retrySupplier, setRetrySupplier] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [approval, setApproval] = useState<CheckoutPriceApproval>();

    useEffect(() => {
        if (!checkout?.userId || !checkout.key || checkout.blocked) return;
        const { userId, key, offers, title, destination, dateFrom, dateTo } = checkout;
        const controller = new AbortController();
        const { signal } = controller;

        async function start(): Promise<void> {
            let draftId: number | undefined;
            try {
                const draft = await resolveOrderDraft(userId, key, signal, {
                    title,
                    destination,
                    dateFrom,
                    dateTo,
                });
                if (signal.aborted) return;
                draftId = draft.id;
                const changed = offers.some(
                    (offer) =>
                        !draft.components.some((component) =>
                            matchesCheckoutOffer(component, offer),
                        ),
                );
                const shouldConfirm =
                    draft.status === 'DRAFT' ||
                    (draft.status === 'ACTION_REQUIRED' &&
                        (changed || Boolean(approval) || retrySupplier));
                if (shouldConfirm) setSubmitting(true);
                if (!approval || !shouldConfirm) setOrder(draft);
                if (!shouldConfirm) return;

                const updated = await confirmCheckoutOrder(
                    draft.id,
                    offers,
                    signal,
                    (snapshot) => {
                        if (!signal.aborted && !approval) setOrder(snapshot);
                    },
                    approval,
                );
                if (!signal.aborted) setOrder(updated);
            } catch (reason) {
                if (signal.aborted) return;

                // A failed reservation can still change a component's status on the server.
                const current = draftId
                    ? await readCheckoutOrder(draftId, signal).catch(() => undefined)
                    : undefined;
                if (signal.aborted) return;
                const priceExceeded =
                    reason instanceof OrderError && reason.code === 'PRICE_APPROVAL_EXCEEDED';
                if (current && !priceExceeded) {
                    setOrder(current);
                    if (['CONFIRMING', 'PAYMENT_PENDING', 'CONFIRMED'].includes(current.status))
                        return;
                }
                if (
                    reason instanceof OrderError &&
                    reason.code === 'OFFER_UNAVAILABLE' &&
                    reason.componentType
                ) {
                    setUnavailable(reason.componentType);
                } else if (
                    reason instanceof OrderError &&
                    (reason.code === 'SUPPLIER_UNAVAILABLE' || reason.code === 'BOOKING_PROCESSING')
                ) {
                    setSupplierFailure({
                        componentType: reason.componentType,
                        checking: reason.code === 'BOOKING_PROCESSING',
                    });
                } else {
                    setError(
                        priceExceeded
                            ? reason.message
                            : approval
                              ? 'Не удалось подтвердить цену, выберите другой вариант'
                              : 'Не удалось запустить бронирование. Попробуйте ещё раз.',
                    );
                }
            } finally {
                if (!signal.aborted) setSubmitting(false);
            }
        }

        void start();
        return (): void => controller.abort();
    }, [checkout, attempt, approval, retrySupplier]);

    const orderId = order?.id;
    const confirming = order?.status === 'CONFIRMING';

    useEffect(() => {
        if (!orderId || error || submitting) return;
        const id = orderId;
        const controller = new AbortController();
        const active = new Set(['CONFIRMING', 'CANCELLING', 'PAYMENT_PENDING']);

        function refresh(): void {
            void readCheckoutOrder(id, controller.signal).then(
                (current) => {
                    if (
                        !controller.signal.aborted &&
                        (active.has(current.status) || current.status !== order?.status)
                    ) {
                        setOrder(current);
                    }
                },
                () => {
                    // Polling remains active as a fallback.
                },
            );
        }

        const unsubscribe = subscribeOrderEvents(id, refresh);
        return (): void => {
            controller.abort();
            unsubscribe();
        };
    }, [orderId, order?.status, error, submitting]);

    useEffect(() => {
        if (!confirming || !orderId || error) return;
        const id = orderId;
        const controller = new AbortController();
        const { signal } = controller;
        const pollUntil = Date.now() + 30_000;
        let timer: ReturnType<typeof setTimeout>;

        async function poll(): Promise<void> {
            try {
                const current = await readCheckoutOrder(id, signal);
                if (signal.aborted) return;
                setOrder(current);
                if (current.status === 'CONFIRMING') {
                    if (Date.now() < pollUntil) {
                        timer = setTimeout(() => void poll(), 1200);
                    } else {
                        setError('Заказ ещё подтверждается. Проверьте статус позже.');
                    }
                }
            } catch {
                if (!signal.aborted) setError('Не удалось проверить статус заказа.');
            }
        }

        timer = setTimeout(() => void poll(), 1200);
        return (): void => {
            controller.abort();
            clearTimeout(timer);
        };
    }, [confirming, orderId, error]);

    function reload(): void {
        setRetrySupplier(Boolean(supplierFailure));
        setOrder(undefined);
        setError(undefined);
        setUnavailable(undefined);
        setSupplierFailure(undefined);
        setApproval(undefined);
        setAttempt((value) => value + 1);
    }

    function acceptPrice(price: CheckoutPriceApproval): void {
        if (submitting) return;
        setError(undefined);
        setSubmitting(true);
        setApproval(price);
        setAttempt((value) => value + 1);
    }

    return {
        order,
        loading: Boolean(
            checkout?.key && !checkout.blocked && !order && !error && !supplierFailure,
        ),
        submitting,
        error,
        unavailable,
        supplierFailure,
        acceptPrice,
        reload,
    };
}
