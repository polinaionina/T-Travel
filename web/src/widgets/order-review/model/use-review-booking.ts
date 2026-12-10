import { useEffect, useState } from 'react';

import type { BookingService, BookingStatus, BookingStatuses, ReviewServices } from './review';

const demoEnabled = import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === 'true';

export function useReviewBooking(services: ReviewServices) {
    const [results, setResults] = useState<BookingStatuses>({});
    const demo = demoEnabled && !services.bookingStatuses;
    const hasTransfer = Boolean(services.transfer);
    const hasInsurance = Boolean(services.insurance);

    useEffect(() => {
        if (!demo) return;

        const controller = new AbortController();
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
                setResults((current) => ({ ...current, [service]: result }));
            }
        }

        for (const service of selected) void book(service);
        return () => controller.abort();
    }, [demo, hasTransfer, hasInsurance]);

    return (service: BookingService): BookingStatus =>
        services.bookingStatuses?.[service] ??
        (demo ? (results[service] ?? 'booking') : 'unconfirmed');
}
