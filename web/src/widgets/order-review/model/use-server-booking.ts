import { useEffect, useState } from 'react';

import {
    confirmCheckoutOrder,
    deleteOrderComponent,
    readCheckoutOrder,
    resolveOrderDraft,
} from '../../../entities/order';
import { subscribeOrderEvents } from '../../../entities/order/api/order-events';
import type { CheckoutOrder, OrderComponentType } from '../../../entities/order';
import type { ReviewBooking } from './review';

export function useServerBooking(booking: ReviewBooking): {
    order?: CheckoutOrder;
    loading: boolean;
    submitting: boolean;
    error?: string;
    reload: () => void;
    removeComponent: (type: OrderComponentType) => Promise<void>;
} {
    // OrderReview is keyed by the draft and the selected offers.
    const [checkout] = useState(booking.checkout);
    const [order, setOrder] = useState<CheckoutOrder>();
    const [error, setError] = useState<string>();
    const [attempt, setAttempt] = useState(0);
    const [submitting, setSubmitting] = useState(false);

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
                    ({ type, offerId }) =>
                        !draft.components.some(
                            (component) => component.type === type && component.offerId === offerId,
                        ),
                );
                const shouldConfirm =
                    draft.status === 'DRAFT' || (draft.status === 'ACTION_REQUIRED' && changed);
                if (shouldConfirm) setSubmitting(true);
                setOrder(draft);
                if (!shouldConfirm) return;

                const updated = await confirmCheckoutOrder(draft.id, offers, signal, (snapshot) => {
                    if (!signal.aborted) setOrder(snapshot);
                });
                if (!signal.aborted) setOrder(updated);
            } catch (reason) {
                if (signal.aborted) return;

                // A failed reservation can still change a component's status on the server.
                const current = draftId
                    ? await readCheckoutOrder(draftId, signal).catch(() => undefined)
                    : undefined;
                if (signal.aborted) return;
                if (current) {
                    setOrder(current);
                    if (['CONFIRMING', 'PAYMENT_PENDING', 'CONFIRMED'].includes(current.status))
                        return;
                }
                setError(
                    reason instanceof Error ? reason.message : 'Не удалось запустить бронирование.',
                );
            } finally {
                if (!signal.aborted) setSubmitting(false);
            }
        }

        void start();
        return (): void => controller.abort();
    }, [checkout, attempt]);

    const orderId = order?.id;
    const confirming = order?.status === 'CONFIRMING';

    useEffect(() => {
        if (!orderId || error) return;
        const id = orderId;
        const active = new Set(['CONFIRMING', 'CANCELLING', 'PAYMENT_PENDING']);

        function refresh(): void {
            void readCheckoutOrder(id, new AbortController().signal).then(
                (current) => {
                    if (active.has(current.status) || current.status !== order?.status) {
                        setOrder(current);
                    }
                },
                () => {
                    // Polling remains active as a fallback.
                },
            );
        }

        const unsubscribe = subscribeOrderEvents(id, refresh);
        return unsubscribe;
    }, [orderId, order?.status, error]);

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
        setOrder(undefined);
        setError(undefined);
        setAttempt((value) => value + 1);
    }

    async function removeComponent(type: OrderComponentType): Promise<void> {
        if (!order) throw new Error('Заказ ещё не загружен');
        const component = order.components
            .filter((item) => item.type === type)
            .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))[0];
        if (!component?.id) throw new Error('Услуга не найдена в заказе');

        const controller = new AbortController();
        try {
            const updated = await deleteOrderComponent(order.id, component.id, controller.signal);
            setOrder(updated);
        } catch (reason) {
            const message = reason instanceof Error ? reason.message : 'Не удалось удалить услугу.';
            throw new Error(message, { cause: reason });
        }
    }

    return {
        order,
        loading: Boolean(checkout?.key && !checkout.blocked && !order && !error),
        submitting,
        error,
        reload,
        removeComponent,
    };
}
