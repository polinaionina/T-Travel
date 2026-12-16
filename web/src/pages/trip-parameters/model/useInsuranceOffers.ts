import { useEffect, useState } from 'react';

import { fetchInsuranceOffers, insuranceOfferQuery } from './insurance-offers';
import type { InsuranceOffer } from './insurance-offers';

type InsuranceState =
    { status: 'loading' } | { status: 'ready'; offers: InsuranceOffer[] } | { status: 'error' };

interface InsuranceResult {
    query: string;
    attempt: number;
    state: Exclude<InsuranceState, { status: 'loading' }>;
}

export function useInsuranceOffers(
    dateFrom: string,
    dateTo: string,
    passengers: number,
    activityCode: string,
    optionCodes: readonly string[],
): { state: InsuranceState; displayOffers: InsuranceOffer[]; retry: () => void } {
    const query =
        dateFrom && dateTo && activityCode
            ? insuranceOfferQuery(dateFrom, dateTo, passengers, activityCode, optionCodes)
            : '';
    const trip = JSON.stringify([dateFrom, dateTo, passengers]);
    const [result, setResult] = useState<InsuranceResult>();
    const [lastQuote, setLastQuote] = useState<{ trip: string; offers: InsuranceOffer[] }>();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!query) return;
        const controller = new AbortController();
        const { signal } = controller;

        void fetchInsuranceOffers(query, signal).then(
            (offers) => {
                if (!signal.aborted) {
                    setResult({ query, attempt, state: { status: 'ready', offers } });
                    setLastQuote({ trip, offers });
                }
            },
            () => {
                if (!signal.aborted) setResult({ query, attempt, state: { status: 'error' } });
            },
        );
        return (): void => controller.abort();
    }, [query, trip, attempt]);

    function retry(): void {
        setAttempt((value) => value + 1);
    }

    const state =
        result?.query === query && result.attempt === attempt
            ? result.state
            : { status: 'loading' as const };

    return {
        state,
        displayOffers:
            state.status === 'ready'
                ? state.offers
                : query && lastQuote?.trip === trip
                  ? lastQuote.offers
                  : [],
        retry,
    };
}
