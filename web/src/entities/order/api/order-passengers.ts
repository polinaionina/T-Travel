import { z } from 'zod';

import { fetchOrchestrator } from '../../../shared/auth/auth-api';
import type { Passenger, PassengerDraft } from '../../passenger';
import { resolveOrderDraft } from './order-checkout';
import type { TripMetadata } from './order-checkout';

const issue = z.object({
    field: z.string().optional(),
    message: z.string().optional(),
    defaultMessage: z.string().optional(),
});

const errorSchema = issue.extend({
    detail: z.string().optional(),
    errors: z.array(issue).optional(),
});

export class PassengerError extends Error {
    readonly field?: string;

    constructor(message: string, field?: string) {
        super(message);
        this.field = field;
    }
}

const passengerResponseSchema = z.object({
    passengers: z.array(
        z.object({
            firstName: z.string().min(1),
            lastName: z.string().min(1),
            middleName: z.string().nullish(),
            birthDate: z.iso.date(),
            citizenship: z.string().nullish(),
            documentType: z.string().nullish(),
            documentNumber: z.string().nullish(),
            documentExpiry: z.iso.date().nullish(),
            gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'NOT_SPECIFIED']),
            comment: z.string().nullish(),
        }),
    ),
    contacts: z
        .object({
            email: z.string().nullish(),
            phone: z.string().nullish(),
        })
        .nullish(),
});

function readError(response: Response, body: unknown): PassengerError {
    const { data } = errorSchema.safeParse(body);
    const fieldError = data?.errors?.[0];
    return new PassengerError(
        fieldError?.defaultMessage ||
            fieldError?.message ||
            data?.message ||
            data?.detail ||
            `Не удалось сохранить данные пассажиров (HTTP ${response.status})`,
        fieldError?.field ?? data?.field,
    );
}

function toApiPassenger(passenger: Passenger): object {
    return {
        firstName: passenger.givenName,
        lastName: passenger.surname,
        middleName: passenger.patronymic || null,
        birthDate: passenger.birthDate,
        citizenship: passenger.citizenship || null,
        documentType: passenger.documentType,
        documentNumber: passenger.documentNumber,
        documentExpiry: passenger.documentExpiry || null,
        gender: passenger.gender === 'female' ? 'FEMALE' : 'MALE',
        comment: null,
    };
}

export async function sendOrderPassengers(
    userId: string,
    checkoutKey: string,
    draft: PassengerDraft,
    signal: AbortSignal,
    metadata?: TripMetadata,
): Promise<number> {
    const { id } = await resolveOrderDraft(userId, checkoutKey, signal, metadata);
    const response = await fetchOrchestrator(`/orders/${id}/passengers`, {
        method: 'PUT',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
            passengers: draft.passengers.map(toApiPassenger),
            contacts: { email: draft.email, phone: draft.phone },
        }),
        signal,
    });
    if (!response.ok) {
        const body: unknown = await response.json().catch(() => undefined);
        throw readError(response, body);
    }
    return id;
}

export async function getOrderPassengers(
    orderId: number,
    signal: AbortSignal,
): Promise<PassengerDraft> {
    const response = await fetchOrchestrator(`/orders/${orderId}/passengers`, {
        headers: { Accept: 'application/json' },
        signal,
    });
    if (!response.ok) {
        const body: unknown = await response.json().catch(() => undefined);
        throw readError(response, body);
    }

    const parsed = passengerResponseSchema.parse(await response.json());
    return {
        email: parsed.contacts?.email ?? '',
        phone: parsed.contacts?.phone ?? '',
        passengers: parsed.passengers.map((passenger) => ({
            givenName: passenger.firstName,
            surname: passenger.lastName,
            patronymic: passenger.middleName ?? '',
            birthDate: passenger.birthDate,
            citizenship: passenger.citizenship ?? '',
            documentType: passenger.documentType ?? '',
            documentNumber: passenger.documentNumber ?? '',
            documentExpiry: passenger.documentExpiry ?? '',
            gender:
                passenger.gender === 'FEMALE'
                    ? 'female'
                    : passenger.gender === 'MALE'
                      ? 'male'
                      : 'male',
        })),
    };
}
