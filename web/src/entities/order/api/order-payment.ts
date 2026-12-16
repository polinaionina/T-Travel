import { z } from 'zod';

import { fetchOrchestrator } from '../../../shared/auth/auth-api';

const paymentResponseSchema = z.object({
    paymentId: z.string().min(1),
    paymentUrl: z.string().min(1),
    status: z.string(),
});

export interface PaymentInitiation {
    paymentId: string;
    paymentUrl: string;
    status: string;
}

export async function initiatePayment(
    orderId: number,
    idempotencyKey: string,
    signal: AbortSignal,
): Promise<PaymentInitiation> {
    const response = await fetchOrchestrator(`/orders/${orderId}/payment`, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({}),
        signal,
    });

    if (!response.ok) {
        const body: unknown = await response.json().catch(() => undefined);
        const { data } = z.object({ message: z.string().optional() }).safeParse(body);
        throw new Error(data?.message || `Не удалось начать оплату (HTTP ${response.status})`);
    }

    return paymentResponseSchema.parse(await response.json());
}
