import { z } from 'zod';

import { fetchOrchestrator } from '../../../shared/auth/auth-api';
import type { Passenger } from '../../passenger';

const orderSchema = z.object({ id: z.number().int().positive() });

export async function sendOrderPassengers(
    userId: string,
    checkoutKey: string,
    passengers: readonly Passenger[],
    signal: AbortSignal,
): Promise<void> {
    const ownerId = Number(userId);
    if (!Number.isSafeInteger(ownerId) || ownerId <= 0) throw new Error('Invalid order owner');

    const headers = { Accept: 'application/json', 'Content-Type': 'application/json' };
    const order = await fetchOrchestrator('/orders', {
        method: 'POST',
        headers: { ...headers, 'Idempotency-Key': checkoutKey },
        body: JSON.stringify({ userId: ownerId }),
        signal,
    });
    if (!order.ok) throw new Error(`POST /orders failed with HTTP ${order.status}`);

    const { id } = orderSchema.parse(await order.json());
    const response = await fetchOrchestrator(`/orders/${id}/passengers`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
            passengers: passengers.map((passenger) => ({
                firstName: passenger.givenName,
                lastName: passenger.surname,
                middleName: passenger.patronymic || null,
                birthDate: passenger.birthDate,
                gender: passenger.gender === 'female' ? 'FEMALE' : 'MALE',
                documentType: passenger.documentType,
                documentNumber: passenger.documentNumber,
            })),
        }),
        signal,
    });
    if (!response.ok) throw new Error(`PUT order passengers failed with HTTP ${response.status}`);
}
