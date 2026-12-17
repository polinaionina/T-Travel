import { useEffect, useRef, useState } from 'react';

import { cancelOrder, readCheckoutOrder } from '../../../entities/order';
import { subscribeOrderEvents } from '../../../entities/order/api/order-events';
import type { CheckoutOrder } from '../../../entities/order';

const cancellable = new Set(['DRAFT', 'ACTION_REQUIRED', 'PAYMENT_FAILED', 'NEEDS_HELP']);
const inProgress = new Set(['CONFIRMING', 'CANCELLING', 'PAYMENT_PENDING']);

function needsRefresh(order: CheckoutOrder): boolean {
    return (
        inProgress.has(order.status) ||
        ((order.status === 'DRAFT' || order.status === 'PAYMENT_FAILED') &&
            order.components.some(({ status }) => status === 'COMPENSATING'))
    );
}

export function useTripDetails(orderId: number): {
    order?: CheckoutOrder;
    error?: string;
    updating: boolean;
    canCancel: boolean;
    refresh: () => void;
    cancel: () => Promise<void>;
} {
    const [order, setOrder] = useState<CheckoutOrder>();
    const [error, setError] = useState<string>();
    const [attempt, setAttempt] = useState(0);
    const [cancelling, setCancelling] = useState(false);
    const cancelRequest = useRef<AbortController | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        const pollUntil = Date.now() + 30_000;
        let timer: ReturnType<typeof setTimeout>;

        async function refreshOrder(): Promise<void> {
            try {
                const snapshot = await readCheckoutOrder(orderId, signal);
                if (signal.aborted) return;
                setOrder(snapshot);
                if (needsRefresh(snapshot)) {
                    if (Date.now() < pollUntil) {
                        timer = setTimeout(() => void refreshOrder(), 1500);
                    } else {
                        setError('Заказ ещё обрабатывается. Обновите статус чуть позже.');
                    }
                }
            } catch (reason) {
                if (!signal.aborted) {
                    setError(
                        reason instanceof Error ? reason.message : 'Не удалось загрузить поездку.',
                    );
                }
            }
        }

        if (!cancelling) void refreshOrder();
        return (): void => {
            controller.abort();
            clearTimeout(timer);
        };
    }, [orderId, attempt, cancelling]);

    useEffect(() => {
        const unsubscribe = subscribeOrderEvents(orderId, () => {
            void readCheckoutOrder(orderId, new AbortController().signal).then(
                (snapshot) => setOrder(snapshot),
                () => {
                    // Polling remains active as a fallback.
                },
            );
        });
        return unsubscribe;
    }, [orderId]);

    useEffect(() => {
        return (): void => cancelRequest.current?.abort();
    }, []);

    const updating = cancelling || Boolean(order && needsRefresh(order));
    const confirmedUpcoming =
        order?.status === 'CONFIRMED' &&
        !!order.dateFrom &&
        order.dateFrom > new Date().toISOString().slice(0, 10);
    const canCancel = Boolean(
        order && !updating && (cancellable.has(order.status) || confirmedUpcoming),
    );

    function refresh(): void {
        setError(undefined);
        setAttempt((value) => value + 1);
    }

    async function cancel(): Promise<void> {
        if (!canCancel || cancelRequest.current) return;
        const controller = new AbortController();
        cancelRequest.current = controller;
        setCancelling(true);
        setError(undefined);
        try {
            const snapshot = await cancelOrder(orderId, controller.signal);
            if (!controller.signal.aborted) setOrder(snapshot);
        } catch (reason) {
            if (!controller.signal.aborted) {
                setError(reason instanceof Error ? reason.message : 'Не удалось отменить поездку.');
            }
        } finally {
            cancelRequest.current = null;
            if (!controller.signal.aborted) setCancelling(false);
        }
    }

    return { order, error, updating, canCancel, refresh, cancel };
}
