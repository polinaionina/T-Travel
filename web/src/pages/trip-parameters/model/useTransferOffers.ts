import { useEffect, useState } from 'react';

import type { FlightOffer } from '../../../entities/flight-offer/flight-offer';
import { mockAuthEnabled } from '../../../shared/auth/auth-store';
import { transfers } from './offer-options';
import type { TransferOffer } from './offer-options';
import { fetchTransferOffers } from './transfer-offers';

type TransferOffersState =
    { status: 'loading' } | { status: 'ready'; offers: TransferOffer[] } | { status: 'error' };

export function useTransferOffers(
    flight: FlightOffer | undefined,
    passengers: number,
): { state: TransferOffersState; retry: () => void } {
    const arrivalDate = flight?.legs[0]?.arrival.date;
    const returnDate = flight?.legs[1]?.departure.date;
    const key = JSON.stringify([arrivalDate, returnDate, passengers]);
    const [result, setResult] = useState<{ key: string; state: TransferOffersState }>();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (mockAuthEnabled || !arrivalDate) return;
        const controller = new AbortController();
        const { signal } = controller;

        void fetchTransferOffers(arrivalDate, returnDate, passengers, signal).then(
            (offers) => {
                if (!signal.aborted) setResult({ key, state: { status: 'ready', offers } });
            },
            () => {
                if (!signal.aborted) setResult({ key, state: { status: 'error' } });
            },
        );
        return (): void => controller.abort();
    }, [arrivalDate, returnDate, passengers, key, attempt]);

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
