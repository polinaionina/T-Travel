import { z } from 'zod';

import { fetchOrchestrator } from '../../../shared/auth/auth-api';

const hotelOffersSchema = z.array(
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

export type HotelOffer = z.infer<typeof hotelOffersSchema>[number];

export async function fetchHotelOffers(query: string, signal: AbortSignal): Promise<HotelOffer[]> {
    const response = await fetchOrchestrator(`/offers?${query}`, {
        headers: { Accept: 'application/json' },
        signal,
    });

    if (!response.ok) throw new Error(`GET /offers failed with HTTP ${response.status}`);

    return hotelOffersSchema.parse(await response.json());
}
