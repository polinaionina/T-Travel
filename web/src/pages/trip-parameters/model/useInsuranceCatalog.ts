import { useEffect, useState } from 'react';

import { fetchInsuranceCatalog } from './insurance-catalog';
import type { InsuranceCatalog } from './insurance-catalog';

type CatalogState =
    { status: 'loading' } | { status: 'error' } | { status: 'ready'; catalog: InsuranceCatalog };

export function useInsuranceCatalog(enabled: boolean): { state: CatalogState; retry: () => void } {
    const [state, setState] = useState<CatalogState>({ status: 'loading' });

    useEffect(() => {
        if (!enabled || state.status !== 'loading') return;
        const controller = new AbortController();
        const { signal } = controller;
        void fetchInsuranceCatalog(signal).then(
            (catalog) => {
                if (!signal.aborted) setState({ status: 'ready', catalog });
            },
            () => {
                if (!signal.aborted) setState({ status: 'error' });
            },
        );
        return (): void => controller.abort();
    }, [enabled, state.status]);

    function retry(): void {
        setState({ status: 'loading' });
    }

    return { state, retry };
}
