import { z } from 'zod';

import type { FlightEndpoint } from '../../../entities/flight-offer/flight-offer';
import { fetchOrchestrator } from '../../../shared/auth/auth-api';
import { offerPresentation, offerPresentationSchema } from '../../../shared/lib/offer-presentation';
import type { TransferOffer } from './offer-options';

const transferResponseSchema = z.object({
    availableOffers: z.array(
        z.object({
            type: z.literal('TRANSFER'),
            offerId: z.string().min(1),
            price: z.number().nonnegative(),
            currency: z.literal('RUB'),
            offer: z.object({
                ...offerPresentationSchema.shape,
                transportType: z.string().min(1),
                cityId: z.number().int().positive(),
                departureAddress: z.string().min(1),
                destinationAddress: z.string().min(1),
                departureDateTime: z.iso.datetime({ local: true, offset: true }).nullish(),
                departureDate: z.iso.date().nullish(),
                passengerCapacity: z.number().int().positive(),
                luggage: z.string().nullish(),
            }),
        }),
    ),
});

type TransferFare = z.infer<typeof transferResponseSchema>['availableOffers'][number];

const vehicleNames = new Map([
    ['ECONOMY', 'Эконом'],
    ['COMFORT', 'Комфортное авто'],
    ['MINIVAN', 'Минивэн'],
]);

const routeNames = new Map([
    ['Airport', 'Аэропорт'],
    ['City centre', 'Центр города'],
    ['Railway station', 'Железнодорожный вокзал'],
]);

interface TransferEndpoint {
    date: string;
    code: string;
    airport: string;
}

function isAirport(address: string, endpoint: TransferEndpoint): boolean {
    const point = address.trim().toLowerCase();
    return [
        'airport',
        'аэропорт',
        endpoint.code.toLowerCase(),
        endpoint.airport.toLowerCase(),
    ].includes(point);
}

const luggageCounts = new Map([
    ['одного', 1],
    ['двух', 2],
    ['трех', 3],
    ['четырех', 4],
    ['пяти', 5],
    ['шести', 6],
    ['семи', 7],
    ['восьми', 8],
    ['девяти', 9],
    ['десяти', 10],
]);

function luggageLabel(luggage: string | null | undefined): string | undefined {
    const text = luggage?.trim();
    if (!text) return undefined;

    const count = /^до (\S+) (?:чемодан(?:а|ов)?|мест(?:а|о)?)\.?$/iu.exec(text)?.[1];
    if (!count) return `Багаж: ${text}`;

    const quantity = /^\d+$/.test(count)
        ? count
        : luggageCounts.get(count.toLowerCase().replaceAll('ё', 'е'));
    return quantity === undefined ? `Багаж: ${text}` : `Багаж: до ${quantity}`;
}

async function fetchDirection(
    cityId: number,
    endpoint: TransferEndpoint,
    returning: boolean,
    passengers: number,
    signal: AbortSignal,
): Promise<Map<string, TransferFare>> {
    const query = new URLSearchParams({
        type: 'TRANSFER',
        city: String(cityId),
        from: returning ? 'City centre' : 'Airport',
        to: returning ? 'Airport' : 'City centre',
        dateFrom: endpoint.date,
        dateTo: endpoint.date,
        passengers: String(passengers),
    });
    const response = await fetchOrchestrator(`/offers?${query}`, {
        headers: { Accept: 'application/json' },
        signal,
    });
    if (!response.ok) throw new Error(`Transfer search failed with HTTP ${response.status}`);

    const { availableOffers } = transferResponseSchema.parse(await response.json());
    const fares = availableOffers.filter(({ offer }) => {
        if (offer.cityId !== cityId || offer.passengerCapacity < passengers) return false;
        const fromAirport = isAirport(offer.departureAddress, endpoint);
        const toAirport = isAirport(offer.destinationAddress, endpoint);
        return returning ? toAirport && !fromAirport : fromAirport && !toAirport;
    });
    const cheapest = new Map<string, TransferFare>();
    for (const fare of fares) {
        const type = fare.offer.transportType;
        const previous = cheapest.get(type);
        if (
            !previous ||
            fare.price < previous.price ||
            (fare.price === previous.price && fare.offerId < previous.offerId)
        ) {
            cheapest.set(type, fare);
        }
    }
    return cheapest;
}

export async function fetchTransferOffers(
    cityId: number,
    arrival: Pick<FlightEndpoint, 'date' | 'code' | 'airport'>,
    departure: Pick<FlightEndpoint, 'date' | 'code' | 'airport'> | undefined,
    passengers: number,
    signal: AbortSignal,
): Promise<TransferOffer[]> {
    const [outbound, inbound] = await Promise.all([
        fetchDirection(cityId, arrival, false, passengers, signal),
        departure ? fetchDirection(cityId, departure, true, passengers, signal) : null,
    ]);

    return Array.from(outbound).flatMap(([type, fare]) => {
        const returnFare = inbound?.get(type);
        if (inbound && !returnFare) return [];

        const legs = [fare, ...(returnFare ? [returnFare] : [])];
        return [
            {
                id: returnFare ? JSON.stringify(legs.map(({ offerId }) => offerId)) : fare.offerId,
                title: vehicleNames.get(type) ?? type,
                ...offerPresentation(fare.offer),
                seats: Math.min(...legs.map(({ offer }) => offer.passengerCapacity)),
                legs: legs.map(({ offer, offerId, price }, index) => ({
                    departure:
                        offer.departureDateTime ??
                        offer.departureDate ??
                        (index === 0 ? arrival.date : (departure?.date ?? arrival.date)),
                    from: routeNames.get(offer.departureAddress) ?? offer.departureAddress,
                    to: routeNames.get(offer.destinationAddress) ?? offer.destinationAddress,
                    price,
                    luggage: luggageLabel(offer.luggage),
                    offerId,
                })),
            },
        ];
    });
}
