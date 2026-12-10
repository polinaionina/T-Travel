import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import type { Passenger } from '../../../entities/passenger';
import editIcon from '../../../shared/assets/edit.svg';
import type { BookingService, ReviewBooking, ReviewServices as Services } from '../model/review';
import { useReviewBooking } from '../model/use-review-booking';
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
    const heading = useRef<HTMLHeadingElement>(null);
    const status = useReviewBooking(services, booking);
    const selected = Object.keys(booking.offers) as BookingService[];
    const failed = selected.filter((service) => status(service) === 'unconfirmed');
    const servicePrices: Record<BookingService, number> = {
        flight: services.flight.price,
        hotel: services.hotel.price,
        transfer: services.transfer?.legs.reduce((sum, leg) => sum + leg.price, 0) ?? 0,
        insurance: services.insurance?.price ?? 0,
    };
    const total = selected.reduce(
        (sum, service) => sum + (status(service) === 'unconfirmed' ? 0 : servicePrices[service]),
        0,
    );
    let paymentHint: string | undefined;
    if (failed.length === 1 && failed[0] === 'hotel') {
        paymentHint = 'Оплата станет доступна после замены отеля';
    } else if (failed.length > 0) {
        paymentHint = 'Оплата станет доступна после замены неподтверждённых услуг';
    } else if (selected.some((service) => status(service) === 'booking')) {
        paymentHint = 'Оплата станет доступна после бронирования всех услуг';
    }

    useEffect(() => {
        heading.current?.focus();
    }, []);

    return (
        <section className={styles.page}>
            <header className={styles.reviewHeader}>
                <h1 ref={heading} tabIndex={-1}>
                    Проверка заказа
                </h1>
                <Link className={styles.editOrder} to={editOrderPath}>
                    <img src={editIcon} alt="" width={18} height={18} />
                    Изменить заказ
                </Link>
            </header>
            <Link className={styles.back} to={passengersPath}>
                <span className={styles.backIcon} aria-hidden="true" />К заполнению данных
            </Link>
            <div className={styles.trip}>
                <h2>{route}</h2>
                <p>{description}</p>
            </div>
            <div className={styles.columns}>
                <ReviewServices services={services} booking={booking} status={status} />
                <ReviewPassengers passengers={passengers} total={total} paymentHint={paymentHint} />
            </div>
        </section>
    );
}
