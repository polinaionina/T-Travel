import { useEffect, useState } from 'react';

import { fetchInsuranceOffers, insuranceOfferQuery } from './insurance-offers';
import type { InsuranceOffer } from './insurance-offers';

type OptionPrices = Record<string, number>;

export function useInsuranceOptionPrices(
    selected: InsuranceOffer | undefined,
    activityCode: string,
    optionCodes: readonly string[],
): { prices?: OptionPrices; loading: boolean } {
    const baseQuery =
        selected &&
        insuranceOfferQuery(
            selected.validFrom,
            selected.validUntil,
            selected.insuredPassengers,
            activityCode,
            [],
        );
    const optionsKey = new URLSearchParams(
        optionCodes.map((code) => ['optionCodes', code]),
    ).toString();
    const tag = baseQuery && optionsKey ? JSON.stringify([baseQuery, optionsKey]) : undefined;
    const [result, setResult] = useState<{ tag: string; prices: Map<string, OptionPrices> }>();

    useEffect(() => {
        if (!baseQuery || !tag) return;
        const controller = new AbortController();
        const { signal } = controller;
        const codes = new URLSearchParams(optionsKey).getAll('optionCodes');

        async function load(baseQuery: string, tag: string): Promise<void> {
            const prices = new Map<string, OptionPrices>();
            try {
                const [baseOffers, extras] = await Promise.all([
                    fetchInsuranceOffers(baseQuery, signal),
                    Promise.allSettled(
                        codes.map((code) => {
                            const params = new URLSearchParams(baseQuery);
                            params.append('optionCodes', code);
                            return fetchInsuranceOffers(params.toString(), signal);
                        }),
                    ),
                ]);
                const basePrices = new Map(
                    baseOffers.map(({ coverageKey, price }) => [coverageKey, price]),
                );

                extras.forEach((result, index) => {
                    if (result.status !== 'fulfilled') return;
                    for (const { coverageKey, price } of result.value) {
                        const basePrice = basePrices.get(coverageKey);
                        if (basePrice === undefined || price < basePrice) continue;

                        const coveragePrices = prices.get(coverageKey) ?? {};
                        coveragePrices[codes[index]] =
                            (Math.round(price * 100) - Math.round(basePrice * 100)) / 100;
                        prices.set(coverageKey, coveragePrices);
                    }
                });
            } catch {
                // Failed quotes leave the option price unavailable.
            }
            if (!signal.aborted) setResult({ tag, prices });
        }

        void load(baseQuery, tag);
        return (): void => controller.abort();
    }, [baseQuery, optionsKey, tag]);

    const currentPrices = result?.tag === tag ? result?.prices : undefined;
    return {
        prices: selected ? currentPrices?.get(selected.coverageKey) : undefined,
        loading: Boolean(optionCodes.length && (!tag || !currentPrices)),
    };
}
