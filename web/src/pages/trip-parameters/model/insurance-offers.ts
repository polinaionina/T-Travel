import { z } from 'zod';

import { fetchOrchestrator } from '../../../shared/auth/auth-api';

const responseSchema = z.object({
    availableOffers: z.array(
        z.object({
            type: z.literal('INSURANCE'),
            offerId: z.string().min(1),
            price: z.number().nonnegative(),
            currency: z.literal('RUB'),
            offer: z.object({
                programName: z.string().min(1),
                coverageAmount: z.number().positive(),
                currency: z.string().regex(/^[A-Z]{3}$/),
                coveredRisks: z.array(z.string()),
                validFrom: z.iso.date(),
                validUntil: z.iso.date(),
                insuranceConditions: z.string().nullish(),
            }),
        }),
    ),
});

export interface InsuranceOffer {
    id: string;
    program: string;
    price: number;
    coverage: string;
    risks: string[];
    validFrom: string;
    validUntil: string;
    conditions?: string;
}

export async function fetchInsuranceOffers(
    query: string,
    signal: AbortSignal,
): Promise<InsuranceOffer[]> {
    const response = await fetchOrchestrator(`/offers?${query}`, {
        headers: { Accept: 'application/json' },
        signal,
    });
    if (!response.ok) throw new Error(`Insurance search failed with HTTP ${response.status}`);

    return responseSchema
        .parse(await response.json())
        .availableOffers.map(({ offerId, price, offer }) => ({
            id: offerId,
            program: offer.programName,
            price,
            coverage: new Intl.NumberFormat('ru-RU', {
                style: 'currency',
                currency: offer.currency,
                maximumFractionDigits: 2,
                minimumFractionDigits: 0,
            }).format(offer.coverageAmount),
            risks: offer.coveredRisks,
            validFrom: offer.validFrom,
            validUntil: offer.validUntil,
            conditions: offer.insuranceConditions ?? undefined,
        }));
}
