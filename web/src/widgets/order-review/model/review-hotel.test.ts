import { describe, expect, it } from 'vitest';

import type { CheckoutOrder } from '../../../entities/order';
import { readReviewHotel } from './review-hotel';

const details = { title: 'Нева', city: 'Санкт-Петербург', price: 6000, nights: '2 ночи' };
const order: CheckoutOrder = {
    id: 1,
    status: 'DRAFT',
    currency: 'RUB',
    totalPrice: 600000,
    components: [
        {
            id: 2,
            type: 'HOTEL',
            status: 'RESERVED',
            offerId: 'selected',
            offer: { name: 'Нева', details },
        },
    ],
};

describe('readReviewHotel', () => {
    it('uses the reservation snapshot for the selected hotel when search omits it', () => {
        expect(readReviewHotel(order, 'selected')).toEqual({
            inOrder: true,
            name: 'Нева',
            hotel: { ...details, id: 'selected' },
        });
        expect(readReviewHotel(order, 'different')).toEqual({ inOrder: false });
    });

    it('keeps the name for the unavailable dialog when reservation failed', () => {
        const failed = { ...order, components: [{ ...order.components[0], status: 'FAILED' }] };
        expect(readReviewHotel(failed, 'selected')).toEqual({
            inOrder: false,
            name: 'Нева',
            hotel: undefined,
        });
    });
});
