import { useEffect, useState } from 'react';

import type { FlightOffer } from '../../../entities/flight-offer/flight-offer';
import { mockAuthEnabled } from '../../../shared/auth/auth-store';
import { transfers } from './offer-options';
import type { TransferOffer } from './offer-options';
import { fetchTransferOffers } from './transfer-offers';

type TransferOffersState =
    { status: 'loading' } | { status: 'ready'; offers: TransferOffer[] } | { status: 'error' };

export function useTransferOffers(
    cityId: number,
    flight: FlightOffer | undefined,
    passengers: number,
): { state: TransferOffersState; retry: () => void } {
    const arrival = flight?.legs[0]?.arrival;
    const departure = flight?.legs[1]?.departure;
    const key = JSON.stringify([cityId, arrival, departure, passengers]);
    const [result, setResult] = useState<{ key: string; state: TransferOffersState }>();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (mockAuthEnabled || !arrival) return;
        const controller = new AbortController();
        const { signal } = controller;

        void fetchTransferOffers(cityId, arrival, departure, passengers, signal).then(
            (offers) => {
                if (!signal.aborted) setResult({ key, state: { status: 'ready', offers } });
            },
            () => {
                if (!signal.aborted) setResult({ key, state: { status: 'error' } });
            },
        );
        return (): void => controller.abort();
    }, [cityId, arrival, departure, passengers, key, attempt]);

    function retry(): void {
        setResult(undefined);
        setAttempt((value) => value + 1);
    }

    return {
        state: mockAuthEnabled
            ? { status: 'ready', offers: transfers }
            : result?.key === key
              ? result.state
              : { status: 'loading' },
        retry,
    };
}
