import { useEffect, useState } from 'react';

import type { BookingService, BookingStatus, BookingStatuses, ReviewServices } from './review';
import { readBookingResults, saveBookingResults } from './review-booking-storage';

const demoEnabled = import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true';

export function useReviewBooking(services: ReviewServices, bookingKey: string) {
    const demo = demoEnabled && !services.bookingStatuses;
    const [results, setResults] = useState<BookingStatuses>(() =>
        demo ? readBookingResults(bookingKey) : {},
    );
    const hasTransfer = Boolean(services.transfer);
    const hasInsurance = Boolean(services.insurance);

    useEffect(() => {
        if (!demo) return;

        const controller = new AbortController();
        const completed = readBookingResults(bookingKey);
        const selected: BookingService[] = ['flight', 'hotel'];
        if (hasTransfer) selected.push('transfer');
        if (hasInsurance) selected.push('insurance');

        async function book(service: BookingService): Promise<void> {
            let result: BookingStatus = 'unconfirmed';
            try {
                const response = await fetch(`/demo/bookings/${service}`, {
                    method: 'POST',
                    signal: controller.signal,
                });
                if (response.ok) result = 'confirmed';
            } catch {
                // A failed request leaves the service unconfirmed.
            }
            if (!controller.signal.aborted) {
                completed[service] = result;
                saveBookingResults(bookingKey, completed);
                setResults({ ...completed });
            }
        }

        for (const service of selected) {
            if (!completed[service]) void book(service);
        }
        return () => controller.abort();
    }, [bookingKey, demo, hasTransfer, hasInsurance]);

    return (service: BookingService): BookingStatus =>
        services.bookingStatuses?.[service] ??
        (demo ? (results[service] ?? 'booking') : 'unconfirmed');
}
