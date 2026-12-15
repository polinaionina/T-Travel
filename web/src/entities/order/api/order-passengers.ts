import { fetchOrchestrator } from '../../../shared/auth/auth-api';
import type { Passenger } from '../../passenger';
import { resolveOrderDraft } from './order-checkout';

export async function sendOrderPassengers(
    userId: string,
    checkoutKey: string,
    passengers: readonly Passenger[],
    signal: AbortSignal,
): Promise<void> {
    const headers = { Accept: 'application/json', 'Content-Type': 'application/json' };
    const { id } = await resolveOrderDraft(userId, checkoutKey, signal);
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
