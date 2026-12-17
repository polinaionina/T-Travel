import { z } from 'zod';

import type { PassengerDraft } from '../../../entities/passenger';

export const reviewDraftParam = 'draft';
const storageKey = 't-travel:passenger-review-draft';

const reviewDraftSchema = z.object({
    id: z.string(),
    tripKey: z.string(),
    userId: z.string().optional(),
    orderId: z.number().int().positive().optional(),
    draft: z.object({
        email: z.string(),
        phone: z.string().regex(/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/),
        passengers: z.array(
            z.object({
                surname: z.string(),
                givenName: z.string(),
                patronymic: z.string(),
                birthDate: z.iso.date(),
                gender: z.enum(['female', 'male']),
                citizenship: z.string(),
                documentType: z.string(),
                documentNumber: z.string(),
                documentExpiry: z.union([z.iso.date(), z.literal('')]),
            }),
        ),
    }),
});

export interface SavedReviewDraft {
    draft: PassengerDraft;
    orderId?: number;
}

export function readReviewDraft(
    id: string | null,
    tripKey: string,
    userId: string | undefined,
    passengerCount: number,
): SavedReviewDraft | undefined {
    if (!id) return;

    try {
        const saved = reviewDraftSchema.safeParse(
            JSON.parse(sessionStorage.getItem(storageKey) ?? 'null'),
        );
        if (
            saved.success &&
            saved.data.id === id &&
            saved.data.tripKey === tripKey &&
            saved.data.userId === userId &&
            saved.data.draft.passengers.length === passengerCount
        ) {
            return { draft: saved.data.draft, orderId: saved.data.orderId };
        }
    } catch {
        // The form remains available if the tab's storage is disabled or unreadable.
    }
}

export function saveReviewDraft(
    id: string,
    tripKey: string,
    userId: string | undefined,
    draft: PassengerDraft,
    orderId?: number,
): void {
    try {
        sessionStorage.setItem(storageKey, JSON.stringify({ id, tripKey, userId, orderId, draft }));
    } catch {
        // The current page can still open review with the in-memory draft.
    }
}
