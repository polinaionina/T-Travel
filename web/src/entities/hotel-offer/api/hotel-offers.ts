import { z } from 'zod';

import { fetchOrchestrator } from '../../../shared/auth/auth-api';
import { mockAuthEnabled } from '../../../shared/auth/auth-store';
import { offerPresentation, offerPresentationSchema } from '../../../shared/lib/offer-presentation';
import type { OfferPresentation } from '../../../shared/lib/offer-presentation';

const demoHotelOffersSchema = z.array(
    z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        image: z.string().min(1),
        city: z.string(),
        rating: z.string(),
        reviews: z.string(),
        price: z.number().nonnegative(),
        distance: z.string(),
        stars: z.number().int().min(0).max(5),
        room: z.string().optional(),
    }),
);

const citiesSchema = z.array(z.object({ id: z.number().int().positive(), code: z.string() }));
const starCount = z.number().int().min(0).max(5).nullish().catch(undefined);

const hotelResponseSchema = z.object({
    availableOffers: z.array(
        z.object({
            type: z.literal('HOTEL'),
            offerId: z.string().min(1),
            price: z.number().nonnegative(),
            currency: z.literal('RUB'),
            offer: z.object({
                ...offerPresentationSchema.shape,
                name: z.string().min(1),
                address: z.string().nullish(),
                rating: starCount,
                stars: starCount,
                roomType: z.string().nullish(),
                capacity: z.number().int(),
                amenities: z.array(z.string()).nullish(),
                cancellationConditions: z.string().nullish(),
            }),
        }),
    ),
});

export interface HotelOffer extends OfferPresentation {
    id: string;
    title: string;
    city: string;
    price: number;
    distance?: string;
    stars?: number;
    room?: string;
    address?: string;
    cancellation?: string;
    amenities?: string[];
}

const streetNames = new Map([
    ['Lenina', 'Ленина'],
    ['Mira', 'Мира'],
    ['Pushkina', 'Пушкина'],
    ['Gagarina', 'Гагарина'],
    ['Sovetskaya', 'Советская'],
    ['Naberezhnaya', 'Набережная'],
]);

function localizeAddress(address: string): string {
    return address.replace(/^st\. ([^,]+)/, (street, name: string) => {
        const translation = streetNames.get(name);
        return translation ? `ул. ${translation}` : street;
    });
}

export async function fetchHotelOffers(
    query: string,
    cityName: string,
    signal: AbortSignal,
): Promise<HotelOffer[]> {
    const init = { headers: { Accept: 'application/json' }, signal };
    const params = new URLSearchParams(query);
    const passengers = Number(params.get('passengers'));

    if (!mockAuthEnabled) {
        const reference = await fetch('/cities', init);
        if (!reference.ok) throw new Error(`GET /cities failed with HTTP ${reference.status}`);

        const cities = citiesSchema.parse(await reference.json());
        const city = cities.find(({ code }) => code === params.get('city'));
        if (!city) return [];

        params.set('city', String(city.id));
    }

    const response = await fetchOrchestrator(`/offers?${params}`, init);

    if (!response.ok) throw new Error(`GET /offers failed with HTTP ${response.status}`);

    const body: unknown = await response.json();
    if (mockAuthEnabled) {
        return demoHotelOffersSchema.parse(body).map((offer) => ({
            ...offer,
            cancellation: 'Бесплатная отмена',
        }));
    }

    const { availableOffers } = hotelResponseSchema.parse(body);
    return availableOffers
        .filter(({ offer }) => offer.capacity >= passengers)
        .map(({ offerId, price, offer }) => ({
            id: offerId,
            title: offer.roomType ? `${offer.name} ${offer.roomType}` : offer.name,
            city: cityName,
            price,
            ...offerPresentation(offer),
            stars: offer.stars ?? offer.rating ?? undefined,
            address: offer.address ? localizeAddress(offer.address) : undefined,
            amenities: offer.amenities ?? undefined,
            cancellation: offer.cancellationConditions ?? undefined,
        }));
}
