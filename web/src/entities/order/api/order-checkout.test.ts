import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchOrchestrator } from '../../../shared/auth/auth-api';
import { confirmCheckoutOrder } from './order-checkout';
import type { CheckoutOffer, CheckoutPriceApproval } from './order-checkout';

vi.mock('../../../shared/auth/auth-api', () => ({ fetchOrchestrator: vi.fn() }));

const request = vi.mocked(fetchOrchestrator);
const signal = new AbortController().signal;
const outbound = { direction: 'OUTBOUND', offerId: 'there', passengers: 1 };
const inbound = { direction: 'RETURN', offerId: 'back', passengers: 1 };
const selection: CheckoutOffer = {
    type: 'FLIGHT',
    offerId: 'bundle',
    items: [outbound, inbound],
};
const reason = 'Цена изменилась для участка RETURN: 500 -> 600';
const approval: CheckoutPriceApproval = {
    componentId: 2,
    type: 'FLIGHT',
    reason,
    total: 1100,
    componentPrice: 1100,
    itemPrices: [
        { ...outbound, price: 500 },
        { ...inbound, price: 600 },
    ],
};

function order(outboundPrice: number, returnPrice: number, componentStatus: string): object {
    return {
        id: 1,
        currency: 'RUB',
        status: 'ACTION_REQUIRED',
        failureReason: reason,
        actionRequiredComponentId: 2,
        totalPrice: outboundPrice + returnPrice,
        components: [
            {
                id: componentStatus === 'RESERVED' ? 3 : 2,
                type: 'FLIGHT',
                status: componentStatus,
                offer: null,
                price: outboundPrice + returnPrice,
                items: [
                    { ...outbound, price: outboundPrice },
                    { ...inbound, price: returnPrice },
                ],
            },
        ],
    };
}

describe('checkout price approval', () => {
    beforeEach(() => request.mockReset());

    it('can reserve and submit the same itinerary through the existing endpoints', async () => {
        request
            .mockResolvedValueOnce(Response.json(order(500, 500, 'CANCELLED')))
            .mockResolvedValueOnce(Response.json(order(500, 600, 'RESERVED')))
            .mockResolvedValueOnce(
                Response.json({ order: { ...order(500, 600, 'RESERVED'), status: 'CONFIRMING' } }),
            );

        const result = await confirmCheckoutOrder(1, [selection], signal, vi.fn(), approval);
        expect(result.status).toBe('CONFIRMING');
        expect(request).toHaveBeenNthCalledWith(
            2,
            '/orders/1/components/FLIGHT',
            expect.objectContaining({ method: 'PUT' }),
        );
        expect(request).toHaveBeenNthCalledWith(
            3,
            '/orders/1/submit',
            expect.objectContaining({ method: 'POST' }),
        );
    });

    it('stops before submit if a leg costs more than approved even with the same total', async () => {
        request
            .mockResolvedValueOnce(Response.json(order(500, 500, 'CANCELLED')))
            .mockResolvedValueOnce(Response.json(order(510, 590, 'RESERVED')));

        await expect(
            confirmCheckoutOrder(1, [selection], signal, vi.fn(), approval),
        ).rejects.toMatchObject({ code: 'PRICE_APPROVAL_EXCEEDED' });
        expect(request).toHaveBeenCalledTimes(2);
    });

    it('does not rebook if the price approval belongs to a replaced component', async () => {
        request.mockResolvedValueOnce(
            Response.json({
                ...order(500, 500, 'CANCELLED'),
                actionRequiredComponentId: 7,
            }),
        );

        await expect(
            confirmCheckoutOrder(1, [selection], signal, vi.fn(), approval),
        ).rejects.toMatchObject({ code: 'PRICE_APPROVAL_STALE' });
        expect(request).toHaveBeenCalledTimes(1);
    });

    it('identifies the affected service when its provider returns 503', async () => {
        request
            .mockResolvedValueOnce(
                Response.json({ ...order(500, 500, 'RESERVED'), status: 'DRAFT' }),
            )
            .mockResolvedValueOnce(
                Response.json({ code: 'SUPPLIER_UNAVAILABLE' }, { status: 503 }),
            );

        await expect(
            confirmCheckoutOrder(
                1,
                [
                    selection,
                    { type: 'HOTEL', offerId: 'hotel' },
                    { type: 'TRANSFER', offerId: 'transfer' },
                ],
                signal,
                vi.fn(),
            ),
        ).rejects.toMatchObject({
            status: 503,
            code: 'SUPPLIER_UNAVAILABLE',
            componentType: 'HOTEL',
        });
        expect(request).toHaveBeenCalledTimes(2);
    });
});
