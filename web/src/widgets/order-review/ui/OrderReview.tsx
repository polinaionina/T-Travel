import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import type { Passenger } from '../../../entities/passenger';
import editIcon from '../assets/edit.svg';
import type { ReviewBooking, ReviewServices as Services } from '../model/review';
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
    total: number;
}

export function OrderReview({
    description,
    route,
    services,
    booking,
    passengers,
    passengersPath,
    editOrderPath,
    total,
}: OrderReviewProps): ReactElement {
    const heading = useRef<HTMLHeadingElement>(null);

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
                <ReviewServices
                    key={JSON.stringify([booking.id, booking.offers])}
                    services={services}
                    booking={booking}
                />
                <ReviewPassengers passengers={passengers} total={total} />
            </div>
        </section>
    );
}
