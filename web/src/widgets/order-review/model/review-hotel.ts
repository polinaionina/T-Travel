import { z } from 'zod';

import type { HotelOffer } from '../../../entities/hotel-offer';
import type { CheckoutOrder } from '../../../entities/order';
import { bookedHotelSchema } from './booked-service-details';

const hotelSnapshot = z.object({
    name: z.string().optional(),
    details: bookedHotelSchema.optional().catch(undefined),
});

export function readReviewHotel(
    order: CheckoutOrder,
    offerId: string,
): { hotel?: HotelOffer; name?: string; inOrder: boolean } {
    const component = order.components.find(
        ({ type, offerId: id }) => type === 'HOTEL' && id === offerId,
    );
    if (!component) return { inOrder: false };

    const { data } = hotelSnapshot.safeParse(component.offer);
    const inOrder =
        ['RESERVING', 'RESERVED', 'CONFIRMED', 'UNKNOWN'].includes(component.status) ||
        (order.status === 'ACTION_REQUIRED' && component.id === order.actionRequiredComponentId);

    return {
        inOrder,
        hotel: inOrder && data?.details ? { ...data.details, id: offerId } : undefined,
        name: data?.name ?? data?.details?.title,
    };
}
