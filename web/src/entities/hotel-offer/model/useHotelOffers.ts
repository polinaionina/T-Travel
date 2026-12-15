import { useEffect, useState } from 'react';

import { fetchHotelOffers } from '../api/hotel-offers';
import type { HotelOffer } from '../api/hotel-offers';

interface HotelSearch {
    city: string;
    cityName: string;
    dateFrom: string;
    dateTo: string;
    passengers: number;
}

export type HotelOffersState =
    | { status: 'loading' }
    | { status: 'ready'; offers: readonly HotelOffer[] }
    | { status: 'error' };

export function useHotelOffers(search: HotelSearch | null): {
    state: HotelOffersState;
    retry: () => void;
} {
    const params = new URLSearchParams({ type: 'HOTEL' });
    if (search) {
        params.set('city', search.city);
        params.set('dateFrom', search.dateFrom);
        params.set('dateTo', search.dateTo);
        params.set('passengers', String(search.passengers));
    }

    const query = search ? params.toString() : null;
    const cityName = search?.cityName;
    const [result, setResult] = useState<{ query: string; state: HotelOffersState }>();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!query || !cityName) return;

        const controller = new AbortController();
        const { signal } = controller;

        void fetchHotelOffers(query, cityName, signal).then(
            (offers) => {
                if (!signal.aborted) setResult({ query, state: { status: 'ready', offers } });
            },
            () => {
                if (!signal.aborted) setResult({ query, state: { status: 'error' } });
            },
        );

        return (): void => controller.abort();
    }, [query, cityName, attempt]);

    function retry(): void {
        setResult(undefined);
        setAttempt((previous) => previous + 1);
    }

    return { state: result?.query === query ? result.state : { status: 'loading' }, retry };
}
