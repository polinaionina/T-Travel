import { useEffect, useState } from 'react';

import { getUserOrders } from '../../../entities/order';
import type { OrderSummary } from '../../../entities/order';

type TripsState =
    { status: 'loading' } | { status: 'ready'; orders: OrderSummary[] } | { status: 'error' };

const defaultUserId = import.meta.env.VITE_USER_ID?.trim() || '7';

export function useTrips(userId = defaultUserId): { state: TripsState; retry: () => void } {
    const [state, setState] = useState<TripsState>({ status: 'loading' });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        void getUserOrders(userId, signal).then(
            (orders) => {
                if (!signal.aborted) setState({ status: 'ready', orders });
            },
            () => {
                if (!signal.aborted) setState({ status: 'error' });
            },
        );

        return (): void => controller.abort();
    }, [attempt, userId]);

    function retry(): void {
        setState({ status: 'loading' });
        setAttempt((previous) => previous + 1);
    }

    return { state, retry };
}
