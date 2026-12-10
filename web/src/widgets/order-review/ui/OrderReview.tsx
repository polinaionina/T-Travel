import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import type { Passenger } from '../../../entities/passenger';
import type { ReviewServices as Services } from '../model/review';
import { ReviewPassengers } from './ReviewPassengers';
import { ReviewServices } from './ReviewServices';
import styles from './OrderReview.module.css';

interface OrderReviewProps {
    description: string;
    route: ReactNode;
    services: Services;
    passengers: readonly Passenger[];
    passengersPath: string;
    total: number;
}

export function OrderReview({
    description,
    route,
    services,
    passengers,
    passengersPath,
    total,
}: OrderReviewProps): ReactElement {
    const heading = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        heading.current?.focus();
    }, []);

    return (
        <section className={styles.page}>
            <header>
                <h1 ref={heading} tabIndex={-1}>
                    Проверка заказа
                </h1>
            </header>
            <Link className={styles.back} to={passengersPath}>
                <span className={styles.backIcon} aria-hidden="true" />К заполнению данных
            </Link>
            <div className={styles.trip}>
                <h2>{route}</h2>
                <p>{description}</p>
            </div>
            <div className={styles.columns}>
                <ReviewServices services={services} />
                <ReviewPassengers passengers={passengers} total={total} />
            </div>
        </section>
    );
}
