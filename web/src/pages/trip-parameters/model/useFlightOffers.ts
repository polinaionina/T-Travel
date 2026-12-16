import { useEffect, useState } from 'react';

import type { FlightOffer } from '../../../entities/flight-offer/flight-offer';
import { mockAuthEnabled } from '../../../shared/auth/auth-store';
import { fetchFlightOffers } from './flight-offers';
import { flightOffers } from './offer-options';
import type { PlannedTrip } from './offer-options';

type FlightOffersState =
    { status: 'loading' } | { status: 'ready'; offers: FlightOffer[] } | { status: 'error' };

export function useFlightOffers(
    trip: PlannedTrip,
    passengers: number,
): { state: FlightOffersState; retry: () => void } {
    const { origin, destination, dates, cabin } = trip;
    const { start, end } = dates;
    const [result, setResult] = useState<FlightOffersState>();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (mockAuthEnabled) return;
        const controller = new AbortController();
        const { signal } = controller;

        void fetchFlightOffers(origin, destination, start, end, cabin, passengers, signal).then(
            (offers) => {
                if (!signal.aborted) setResult({ status: 'ready', offers });
            },
            () => {
                if (!signal.aborted) setResult({ status: 'error' });
            },
        );

        return (): void => controller.abort();
    }, [origin, destination, start, end, cabin, passengers, attempt]);

    function retry(): void {
        setResult(undefined);
        setAttempt((previous) => previous + 1);
    }

    return {
        state: mockAuthEnabled
            ? { status: 'ready', offers: flightOffers(trip) }
            : (result ?? { status: 'loading' }),
        retry,
    };
}
