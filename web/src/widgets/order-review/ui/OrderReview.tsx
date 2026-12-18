import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';

import type { CheckoutOrder } from '../../../entities/order';
import { matchesCheckoutOffer } from '../../../entities/order/api/order-checkout';
import { readComponentEvents } from '../../../entities/order/api/order-events';
import type { ComponentEvent } from '../../../entities/order/api/order-events';
import type { Passenger } from '../../../entities/passenger';
import editIcon from '../../../shared/assets/edit.svg';
import { Button } from '../../../shared/ui/button';
import { readBookingIssue } from '../model/booking-issue';
import type {
    BookingService,
    BookingStatus,
    ReviewBooking,
    ReviewServices as Services,
} from '../model/review';
import { useReviewBooking } from '../model/use-review-booking';
import { useServerBooking } from '../model/use-server-booking';
import { BookingIssueDialog } from './BookingIssueDialog';
import { ReviewPassengers } from './ReviewPassengers';
import { ReviewServices } from './ReviewServices';
import { TripHeading } from './TripHeading';
import styles from './OrderReview.module.css';

interface OrderReviewProps {
    description: string;
    route: ReactNode;
    services: Services;
    booking: ReviewBooking;
    passengers: readonly Passenger[];
    passengersPath: string;
    editOrderPath: string;
    onReplaceService: (service: BookingService) => void;
}

export function OrderReview({
    description,
    route,
    services,
    booking,
    passengers,
    passengersPath,
    editOrderPath,
    onReplaceService,
}: OrderReviewProps): ReactElement {
    const [priceEvents, setPriceEvents] = useState<{ key: string; events: ComponentEvent[] }>();
    const server = useServerBooking(booking);

    function serverComponent(
        service: BookingService,
    ): CheckoutOrder['components'][number] | undefined {
        const selection = booking.checkout?.offers.find(
            ({ type }) => type === service.toUpperCase(),
        );
        return server.order?.components.find(
            (item) => selection && matchesCheckoutOffer(item, selection),
        );
    }

    const demoStatus = useReviewBooking(services, booking);
    const serverStatus = server.order?.status;
    const serverEditable = serverStatus === 'DRAFT' || serverStatus === 'ACTION_REQUIRED';
    const live = Boolean(booking.checkout);
    const canEdit =
        !live || (!server.loading && !server.submitting && (serverEditable || !serverStatus));
    const supplierFailure = !server.submitting && server.supplierFailure;
    const currentIssue =
        server.submitting || supplierFailure
            ? undefined
            : readBookingIssue(server.order, server.unavailable);
    const relevantIssue =
        currentIssue &&
        (server.unavailable ||
            serverComponent(currentIssue.service)?.id === server.order?.actionRequiredComponentId)
            ? currentIssue
            : undefined;
    const orderId = server.order?.id;
    const componentId = relevantIssue?.price?.approval.componentId;
    const eventKey =
        componentId &&
        JSON.stringify([orderId, componentId, relevantIssue?.price?.approval.reason]);
    useEffect(() => {
        if (!eventKey || !orderId || !componentId) return;
        const controller = new AbortController();
        void readComponentEvents(orderId, componentId, controller.signal)
            .catch(() => [])
            .then((events): void => {
                if (!controller.signal.aborted) setPriceEvents({ key: eventKey, events });
            });
        return (): void => controller.abort();
    }, [orderId, componentId, eventKey]);

    const issue = !eventKey
        ? relevantIssue
        : priceEvents?.key === eventKey
          ? readBookingIssue(server.order, undefined, priceEvents.events)
          : undefined;
    const approval = issue?.price?.approval;

    function status(service: BookingService): BookingStatus | undefined {
        if (!live) return demoStatus(service);
        const component = serverComponent(service);
        if (component?.status === 'CONFIRMED') return 'confirmed';
        if (supplierFailure && supplierFailure.componentType === service.toUpperCase()) return;
        if (
            server.unavailable === service.toUpperCase() ||
            (component?.status &&
                ['FAILED', 'CANCELLED', 'COMPENSATING'].includes(component.status)) ||
            (serverStatus === 'ACTION_REQUIRED' &&
                component?.id &&
                component.id === server.order?.actionRequiredComponentId)
        )
            return 'unconfirmed';
        if (server.loading || server.submitting || serverStatus === 'CONFIRMING') return 'booking';
    }
    const selected = Object.keys(booking.offers) as BookingService[];
    const servicePrices: Record<BookingService, number> = {
        flight: services.flight.price,
        hotel: services.hotel.price,
        transfer: services.transfer?.legs.reduce((sum, leg) => sum + leg.price, 0) ?? 0,
        insurance: services.insurance?.price ?? 0,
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
        server.error ??
        (serverStatus === 'ACTION_REQUIRED' && !relevantIssue && !server.submitting
            ? 'Замените неподтверждённые услуги.'
            : undefined);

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
            <TripHeading route={route} description={description} />
            {supplierFailure ? (
                <BookingIssueDialog
                    key="supplier-unavailable"
                    kind="supplier"
                    service={
                        supplierFailure.componentType?.toLowerCase() as BookingService | undefined
                    }
                    checking={supplierFailure.checking}
                    onRetry={server.reload}
                />
            ) : (
                issue && (
                    <BookingIssueDialog
                        key={eventKey || issue.service}
                        service={issue.service}
                        hotelName={services.hotel.title}
                        price={issue.price}
                        message={server.error}
                        onAccept={approval ? (): void => server.acceptPrice(approval) : undefined}
                        onReplace={() => onReplaceService(issue.service)}
                    />
                )
            )}
            {bookingNotice && !issue && !supplierFailure && (
                <div>
                    <p role={server.error ? 'alert' : 'status'}>{bookingNotice}</p>
                    {server.error && (
                        <Button variant="secondary" onClick={server.reload}>
                            Повторить
                        </Button>
                    )}
                </div>
            )}
            <div className={styles.columns}>
                <ReviewServices services={services} booking={booking} status={status} />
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
