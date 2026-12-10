import { z } from 'zod';

import type { BookingStatuses } from './review';

const storageKey = 't-travel:review-booking';
const service = z.enum(['flight', 'hotel', 'transfer', 'insurance']);
const result = z.enum(['confirmed', 'unconfirmed']);
const savedBooking = z.object({
    key: z.string(),
    results: z.partialRecord(service, result),
});

export function readBookingResults(key: string): BookingStatuses {
    try {
        const saved = savedBooking.safeParse(
            JSON.parse(sessionStorage.getItem(storageKey) ?? 'null'),
        );
        if (saved.success && saved.data.key === key) return saved.data.results;
    } catch {
        // Continue with the current page if session storage is unavailable.
    }

    return {};
}

export function saveBookingResults(key: string, results: BookingStatuses): void {
    try {
        sessionStorage.setItem(storageKey, JSON.stringify({ key, results }));
    } catch {
        // Statuses still update on the current page.
    }
}
