import { z } from 'zod';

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
                activityCode: z.string().min(1),
                optionCodes: z.array(z.string()),
                insuredPassengers: z.number().int().positive(),
            }),
        }),
    ),
});

export interface InsuranceOffer {
    id: string;
    program: string;
    coverageKey: string;
    price: number;
    coverage: string;
    risks: string[];
    validFrom: string;
    validUntil: string;
    conditions?: string;
    activityCode: string;
    optionCodes: string[];
    insuredPassengers: number;
}

export function insuranceOfferQuery(
    dateFrom: string,
    dateTo: string,
    passengers: number,
    activityCode: string,
    optionCodes: readonly string[],
): string {
    const params = new URLSearchParams({
        dateFrom,
        dateTo,
        passengers: String(passengers),
        activityCode,
    });
    for (const code of [...new Set(optionCodes)].sort()) params.append('optionCodes', code);
    return params.toString();
}

export async function fetchInsuranceOffers(
    query: string,
    signal: AbortSignal,
): Promise<InsuranceOffer[]> {
    const response = await fetch(`/insurance/offers?${query}`, {
        headers: { Accept: 'application/json' },
        signal,
    });
    if (!response.ok) throw new Error(`Insurance search failed with HTTP ${response.status}`);

    const offers = responseSchema
        .parse(await response.json())
        .availableOffers.map(({ offerId, price, offer }) => ({
            id: offerId,
            program: offer.programName,
            coverageKey: JSON.stringify([offer.programName, offer.coverageAmount, offer.currency]),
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
            activityCode: offer.activityCode,
            optionCodes: offer.optionCodes,
            insuredPassengers: offer.insuredPassengers,
        }));
    const requested = new URLSearchParams(query);
    const selectedOptions = requested.getAll('optionCodes').sort();
    const matchesSelection = offers.every(
        (offer) =>
            offer.activityCode === requested.get('activityCode') &&
            offer.insuredPassengers === Number(requested.get('passengers')) &&
            [...offer.optionCodes].sort().join(',') === selectedOptions.join(','),
    );
    if (!matchesSelection) throw new Error('Insurance quotes do not match the selected options');
    return offers;
}
