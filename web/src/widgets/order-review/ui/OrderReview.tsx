import { useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';

import type { Passenger } from '../../../entities/passenger';
import editIcon from '../../../shared/assets/edit.svg';
import { Button } from '../../../shared/ui/button';
import type {
    BookingService,
    BookingStatus,
    ReviewBooking,
    ReviewServices as Services,
} from '../model/review';
import { useReviewBooking } from '../model/use-review-booking';
import { useServerBooking } from '../model/use-server-booking';
import { ReviewPassengers } from './ReviewPassengers';
import { ReviewServices } from './ReviewServices';
import styles from './OrderReview.module.css';

interface OrderReviewProps {
    description: string;
    route: ReactNode;
    services: Services;
    booking: ReviewBooking;
    passengers: readonly Passenger[];
    passengersPath: string;
    editOrderPath: string;
}

export function OrderReview({
    description,
    route,
    services,
    booking,
    passengers,
    passengersPath,
    editOrderPath,
}: OrderReviewProps): ReactElement {
    const [removedServices, setRemovedServices] = useState<Set<BookingService>>(new Set());
    const [removeError, setRemoveError] = useState<string>();
    const displayedServices: Services = {
        ...services,
        transfer: removedServices.has('transfer') ? undefined : services.transfer,
        insurance: removedServices.has('insurance') ? undefined : services.insurance,
    };
    const demoStatus = useReviewBooking(displayedServices, booking);
    const server = useServerBooking(booking);
    const serverStatus = server.order?.status;
    const serverEditable = serverStatus === 'DRAFT' || serverStatus === 'ACTION_REQUIRED';
    const live = Boolean(booking.checkout);
    const canEdit =
        !live || (!server.loading && !server.submitting && (serverEditable || !serverStatus));

    function status(service: BookingService): BookingStatus {
        if (!live) return demoStatus(service);
        const selectedOffer = booking.checkout?.offers.find(
            ({ type }) => type === service.toUpperCase(),
        );
        const selectedOfferIds = selectedOffer?.items?.length
            ? selectedOffer.items.map((item) => item.offerId)
            : selectedOffer?.offerId
              ? [selectedOffer.offerId]
              : [];
        const component = server.order?.components.find(
            ({ type, offerId }) =>
                type === selectedOffer?.type && selectedOfferIds.includes(offerId ?? ''),
        );
        if (component?.status === 'CONFIRMED') return 'confirmed';
        if (component?.status === 'FAILED' || component?.status === 'CANCELLED')
            return 'unconfirmed';
        if (server.loading || server.submitting || serverStatus === 'CONFIRMING') return 'booking';
        if (component?.status === 'RESERVED') return 'reserved';
        return 'not-started';
    }
    const selected = Object.keys(booking.offers).filter(
        (service) => !removedServices.has(service as BookingService),
    ) as BookingService[];
    const servicePrices: Record<BookingService, number> = {
        flight: displayedServices.flight.price,
        hotel: displayedServices.hotel.price,
        transfer: displayedServices.transfer?.legs.reduce((sum, leg) => sum + leg.price, 0) ?? 0,
        insurance: displayedServices.insurance?.price ?? 0,
    };
    const estimatedTotal = selected.reduce(
        (sum, service) =>
            sum + (!live && status(service) === 'unconfirmed' ? 0 : servicePrices[service]),
        0,
    );
    const total = server.order ? server.order.totalPrice / 100 : estimatedTotal;
    const paymentDisabled = live
        ? serverStatus !== 'PAYMENT_PENDING'
        : selected.some((service) => status(service) !== 'confirmed');
    const showPaymentHint =
        paymentDisabled && serverStatus !== 'CONFIRMED' && serverStatus !== 'CANCELLED';
    const bookingNotice =
        booking.checkout?.blocked ??
        removeError ??
        server.error ??
        (serverStatus === 'ACTION_REQUIRED'
            ? server.order?.failureReason || 'Замените неподтверждённые услуги.'
            : undefined);

    function reload(): void {
        setRemovedServices(new Set());
        setRemoveError(undefined);
        server.reload();
    }

    async function removeService(service: BookingService): Promise<void> {
        setRemoveError(undefined);
        try {
            await server.removeComponent(service.toUpperCase() as Uppercase<BookingService>);
            setRemovedServices((current) => new Set([...current, service]));
        } catch (reason) {
            setRemoveError(reason instanceof Error ? reason.message : 'Не удалось удалить услугу.');
        }
    }

    return (
        <section className={styles.page}>
            <header className={styles.reviewHeader}>
                <h1>Проверка заказа</h1>
                {canEdit && (
                    <Link className={styles.editOrder} to={editOrderPath}>
                        <img src={editIcon} alt="" width={18} height={18} />
                        Изменить заказ
                    </Link>
                )}
            </header>
            {canEdit && (
                <Link className={styles.back} to={passengersPath}>
                    <span className={styles.backIcon} aria-hidden="true" />К заполнению данных
                </Link>
            )}
            <div className={styles.trip}>
                <h2>{route}</h2>
                <p>{description}</p>
            </div>
            {bookingNotice && (
                <div>
                    <p role={server.error ? 'alert' : 'status'}>{bookingNotice}</p>
                    {(server.error || removeError) && (
                        <Button variant="secondary" onClick={reload}>
                            Повторить
                        </Button>
                    )}
                </div>
            )}
            <div className={styles.columns}>
                <ReviewServices
                    services={displayedServices}
                    booking={booking}
                    status={status}
                    onRemove={canEdit ? removeService : undefined}
                />
                <ReviewPassengers
                    passengers={passengers}
                    total={total}
                    paymentDisabled={paymentDisabled}
                    showPaymentHint={showPaymentHint}
                    orderStatus={serverStatus}
                    orderId={server.order?.id}
                    checkoutKey={booking.checkout?.key}
                />
            </div>
        </section>
    );
}
