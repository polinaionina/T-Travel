import { useEffect, useState } from 'react';

import type {
    BookingService,
    BookingStatus,
    BookingStatuses,
    ReviewBooking,
    ReviewServices,
} from './review';
import { readBookingResults, saveBookingResults } from './review-booking-storage';

const demoEnabled = import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true';

export function useReviewBooking(services: ReviewServices, booking: ReviewBooking) {
    const demo = demoEnabled && !services.bookingStatuses;
    const [activeBooking] = useState(booking);
    const [results, setResults] = useState<BookingStatuses>(() =>
        demo ? readBookingResults(activeBooking) : {},
    );

    useEffect(() => {
        if (!demo) return;

        const controller = new AbortController();
        const completed = readBookingResults(activeBooking);
        const selected = Object.keys(activeBooking.offers) as BookingService[];
        saveBookingResults(activeBooking, completed);

        async function book(service: BookingService, offerId: string): Promise<void> {
            let result: BookingStatus = 'unconfirmed';
            let refused = false;
            try {
                const response = await fetch(`/demo/bookings/${service}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ offerId }),
                    signal: controller.signal,
                });
                if (response.ok) result = 'confirmed';
                refused = response.status === 409;
            } catch {
                // A failed request leaves the service unconfirmed.
            }
            if (!controller.signal.aborted) {
                completed[service] = result;
                saveBookingResults(
                    activeBooking,
                    completed,
                    refused ? { service, id: offerId } : undefined,
                );
                setResults({ ...completed });
            }
        }

        for (const service of selected) {
            const offerId =
                service === 'hotel'
                    ? (activeBooking.hotelOfferId ?? activeBooking.offers.hotel)
                    : activeBooking.offers[service];
            if (offerId && !completed[service]) void book(service, offerId);
        }
        return () => controller.abort();
    }, [activeBooking, demo]);

    return (service: BookingService): BookingStatus =>
        services.bookingStatuses?.[service] ??
        (demo ? (results[service] ?? 'booking') : 'unconfirmed');
}
