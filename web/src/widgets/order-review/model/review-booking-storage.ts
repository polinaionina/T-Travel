import { z } from 'zod';

import type { BookingService, BookingStatuses, ReviewBooking } from './review';

const storageKey = 't-travel:review-booking';
const service = z.enum(['flight', 'hotel', 'transfer', 'insurance']);
const result = z.enum(['confirmed', 'unconfirmed']);
const savedBooking = z.object({
    id: z.string(),
    results: z.partialRecord(service, z.object({ offer: z.string(), status: result })),
    rejected: z.partialRecord(service, z.array(z.string())).optional(),
});
const previousBooking = z.object({
    key: z.string(),
    results: z.partialRecord(service, result),
});

export function readRejectedOffers(id: string | null): Partial<Record<BookingService, string[]>> {
    if (!id) return {};
    try {
        const saved = savedBooking.safeParse(
            JSON.parse(sessionStorage.getItem(storageKey) ?? 'null'),
        );
        if (saved.success && saved.data.id === id) {
            if (saved.data.rejected) return saved.data.rejected;

            const rejected: Partial<Record<BookingService, string[]>> = {};
            for (const kind of service.options) {
                const entry = saved.data.results[kind];
                if (entry?.status === 'unconfirmed') rejected[kind] = [entry.offer];
            }
            return rejected;
        }
    } catch {
        // Continue if tab storage is unavailable.
    }

    return {};
}

export function readBookingResults(booking: ReviewBooking): BookingStatuses {
    try {
        const stored: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
        const saved = savedBooking.safeParse(stored);
        if (saved.success && saved.data.id === booking.id) {
            const results: BookingStatuses = {};
            for (const kind of service.options) {
                const entry = saved.data.results[kind];
                if (entry && entry.offer === booking.offers[kind]) results[kind] = entry.status;
            }
            return results;
        }

        const previous = previousBooking.safeParse(stored);
        if (previous.success && previous.data.key === booking.previousKey)
            return previous.data.results;
    } catch {
        // Continue with the current page if session storage is unavailable.
    }

    return {};
}

export function saveBookingResults(
    booking: ReviewBooking,
    results: BookingStatuses,
    refused?: { service: BookingService; id: string },
): void {
    try {
        const entries: Partial<Record<BookingService, { offer: string; status: string }>> = {};
        for (const kind of service.options) {
            const offer = booking.offers[kind];
            const status = results[kind];
            if (offer && status && status !== 'booking') entries[kind] = { offer, status };
        }
        const rejected = readRejectedOffers(booking.id);
        if (refused) {
            rejected[refused.service] = [
                ...new Set([...(rejected[refused.service] ?? []), refused.id]),
            ];
        }
        sessionStorage.setItem(
            storageKey,
            JSON.stringify({ id: booking.id, results: entries, rejected }),
        );
    } catch {
        // Statuses still update on the current page.
    }
}
