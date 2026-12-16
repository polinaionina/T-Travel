import { z } from 'zod';

import type {
    FlightEndpoint,
    FlightOffer as Itinerary,
} from '../../../entities/flight-offer/flight-offer';
import { fetchOrchestrator } from '../../../shared/auth/auth-api';
import aeroflot from '../assets/offers/aeroflot.png';
import { cityLabel } from './cities';
import type { TripCity } from './cities';
import type { Cabin } from './trip-parameters';

const flightResponseSchema = z.object({
    availableOffers: z.array(
        z.object({
            type: z.literal('FLIGHT'),
            offerId: z.string().min(1),
            price: z.number().nonnegative(),
            currency: z.literal('RUB'),
            offer: z.object({
                departureAirport: z.string().min(1),
                arrivalAirport: z.string().min(1),
                departureDateTime: z.iso.datetime({ local: true, offset: true }),
                arrivalDateTime: z.iso.datetime({ local: true, offset: true }),
                airline: z.string().min(1),
                flightNumber: z.string().min(1),
                fare: z.string().min(1),
                baggage: z.string().nullish(),
                handLuggage: z.string().nullish(),
                refundConditions: z.string().nullish(),
            }),
        }),
    ),
});

type FlightQuote = z.infer<typeof flightResponseSchema>['availableOffers'][number];

const dateLabel = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
    timeZone: 'UTC',
});

function endpoint(city: TripCity, code: string, timestamp: number): FlightEndpoint {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: city.timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(timestamp);
    const { year, month, day, hour, minute } = Object.fromEntries(
        parts.map(({ type, value }) => [type, value]),
    );
    return {
        city: cityLabel(city),
        code,
        airport: city.airports.find((airport) => airport.code === code)?.name ?? code,
        date: `${year}-${month}-${day}`,
        time: `${hour}:${minute}`,
    };
}

interface FlightSegment {
    departureAt: number;
    arrivalAt: number;
    carrier: Itinerary['carriers'][number];
    leg: Itinerary['legs'][number];
    offerId: string;
    price: number;
}

function flightTimestamp(value: string): number {
    // Older supplier responses omit the UTC offset.
    return Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/u.test(value) ? value : `${value}Z`);
}

function readSegment(quote: FlightQuote, from: TripCity, to: TripCity): FlightSegment {
    const { offer, offerId, price } = quote;
    const departureAt = flightTimestamp(offer.departureDateTime);
    const arrivalAt = flightTimestamp(offer.arrivalDateTime);
    const departure = endpoint(from, offer.departureAirport, departureAt);
    const arrival = endpoint(to, offer.arrivalAirport, arrivalAt);
    const durationMinutes = Math.round((arrivalAt - departureAt) / 60_000);

    return {
        departureAt,
        arrivalAt,
        offerId,
        price,
        carrier: {
            name: offer.airline,
            logo: offer.airline.toLowerCase() === 'aeroflot' ? aeroflot : undefined,
            flightNumber: offer.flightNumber,
        },
        leg: {
            departure,
            arrival,
            durationMinutes,
            duration: `${Math.floor(durationMinutes / 60)} ч ${durationMinutes % 60} мин`,
            dates: `${dateLabel.format(new Date(departure.date))} – ${dateLabel.format(new Date(arrival.date))}`,
            route: `${departure.airport} (${departure.code}) – ${arrival.airport} (${arrival.code})`,
            baggage: Boolean(offer.baggage),
            fare: {
                offerId,
                price,
                baggage: offer.baggage ?? undefined,
                handLuggage: offer.handLuggage ?? undefined,
                refundConditions: offer.refundConditions ?? undefined,
            },
        },
    };
}

async function fetchFlightQuotes(
    params: URLSearchParams,
    signal: AbortSignal,
): Promise<FlightQuote[]> {
    const response = await fetchOrchestrator(`/offers?${params}`, {
        headers: { Accept: 'application/json' },
        signal,
    });
    if (!response.ok) throw new Error(`Flight search failed with HTTP ${response.status}`);

    const { availableOffers } = flightResponseSchema.parse(await response.json());
    return availableOffers;
}

async function fetchSegments(
    from: TripCity,
    to: TripCity,
    day: string,
    cabin: Cabin,
    passengers: number,
    signal: AbortSignal,
): Promise<FlightSegment[]> {
    // The supplier searches UTC days, while the selected day is local to the departure city.
    const dayInUtc = Date.parse(day);
    const dateFrom = new Date(dayInUtc - 86_400_000).toISOString().slice(0, 10);
    const dateTo = new Date(dayInUtc + 86_400_000).toISOString().slice(0, 10);
    const quotes = await Promise.all(
        from.airports.flatMap(({ code: origin }) =>
            to.airports.map(({ code: destination }) =>
                fetchFlightQuotes(
                    new URLSearchParams({
                        type: 'FLIGHT',
                        from: origin,
                        to: destination,
                        dateFrom,
                        dateTo,
                        passengers: String(passengers),
                    }),
                    signal,
                ),
            ),
        ),
    );
    const fareClass = cabin.toUpperCase();
    return quotes
        .flat()
        .filter(({ offer }) => offer.fare === fareClass)
        .map((quote) => readSegment(quote, from, to))
        .filter(({ leg }) => leg.departure.date === day)
        .sort((left, right) => left.departureAt - right.departureAt);
}

function itinerary(segments: FlightSegment[], passengers: number): Itinerary {
    const ids = segments.map(({ offerId }) => offerId);
    return {
        id: ids.length === 1 ? ids[0] : JSON.stringify(ids),
        price:
            (segments.reduce((sum, { price }) => sum + Math.round(price * 100), 0) * passengers) /
            100,
        legs: segments.map(({ leg }) => leg),
        carriers: segments.map(({ carrier }) => carrier),
    };
}

export async function fetchFlightOffers(
    from: TripCity,
    to: TripCity,
    start: string,
    end: string,
    cabin: Cabin,
    passengers: number,
    signal: AbortSignal,
): Promise<Itinerary[]> {
    const [outbound, inbound] = await Promise.all([
        fetchSegments(from, to, start, cabin, passengers, signal),
        end ? fetchSegments(to, from, end, cabin, passengers, signal) : undefined,
    ]);

    return outbound.flatMap((first) =>
        inbound
            ? inbound
                  .filter((last) => last.departureAt > first.arrivalAt)
                  .map((last) => itinerary([first, last], passengers))
            : [itinerary([first], passengers)],
    );
}
