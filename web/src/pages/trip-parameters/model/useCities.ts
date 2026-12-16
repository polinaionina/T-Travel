import { useEffect, useState } from 'react';

import { mockAuthEnabled } from '../../../shared/auth/auth-store';
import { demoCities, fetchCities } from './cities';
import type { TripCity } from './cities';

type CitiesState =
    { status: 'loading' } | { status: 'error' } | { status: 'ready'; cities: TripCity[] };

export function useCities(): { state: CitiesState; retry: () => void } {
    const [state, setState] = useState<CitiesState>(
        mockAuthEnabled ? { status: 'ready', cities: demoCities } : { status: 'loading' },
    );
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (mockAuthEnabled) return;
        const controller = new AbortController();
        const { signal } = controller;
        void fetchCities(signal).then(
            (cities) => {
                if (!signal.aborted) setState({ status: 'ready', cities });
            },
            () => {
                if (!signal.aborted) setState({ status: 'error' });
            },
        );
        return (): void => controller.abort();
    }, [attempt]);

    function retry(): void {
        setState({ status: 'loading' });
        setAttempt((value) => value + 1);
    }

    return { state, retry };
}
