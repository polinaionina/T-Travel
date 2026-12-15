import { useEffect, useState } from 'react';

import { fetchInsuranceOffers } from './insurance-offers';
import type { InsuranceOffer } from './insurance-offers';

type InsuranceState =
    { status: 'loading' } | { status: 'ready'; offers: InsuranceOffer[] } | { status: 'error' };

export function useInsuranceOffers(
    dateFrom: string,
    dateTo: string,
    passengers: number,
): { state: InsuranceState; retry: () => void } {
    const query =
        dateFrom &&
        dateTo &&
        new URLSearchParams({
            type: 'INSURANCE',
            dateFrom,
            dateTo,
            passengers: String(passengers),
        }).toString();
    const [result, setResult] = useState<{ query: string; state: InsuranceState }>();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!query) return;
        const controller = new AbortController();
        const { signal } = controller;

        void fetchInsuranceOffers(query, signal).then(
            (offers) => {
                if (!signal.aborted) setResult({ query, state: { status: 'ready', offers } });
            },
            () => {
                if (!signal.aborted) setResult({ query, state: { status: 'error' } });
            },
        );
        return (): void => controller.abort();
    }, [query, attempt]);

    function retry(): void {
        setResult(undefined);
        setAttempt((value) => value + 1);
    }

    return { state: result?.query === query ? result.state : { status: 'loading' }, retry };
}
