import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

import type { Passenger } from '../../../entities/passenger';
import type { EditPaths, ReviewServices as Services } from '../model/review';
import { ReviewPassengers } from './ReviewPassengers';
import { ReviewServices } from './ReviewServices';
import styles from './OrderReview.module.css';

interface OrderReviewProps {
    description: string;
    route: ReactNode;
    services: Services;
    passengers: readonly Passenger[];
    editPaths: EditPaths;
    total: number;
}

export function OrderReview({
    description,
    route,
    services,
    passengers,
    editPaths,
    total,
}: OrderReviewProps): ReactElement {
    const heading = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        heading.current?.focus();
    }, []);

    return (
        <section className={styles.page}>
            <header className={styles.intro}>
                <h1 ref={heading} tabIndex={-1}>
                    Проверка заказа
                </h1>
                <p>Проверьте детали поездки перед оплатой</p>
            </header>
            <Link className={styles.back} to={editPaths.passengers}>
                ← К заполнению данных
            </Link>
            <div className={styles.trip}>
                <h2>Состав поездки</h2>
                <p>
                    {route} · {description}
                </p>
            </div>
            <div className={styles.columns}>
                <ReviewServices
                    services={services}
                    tripDescription={description}
                    editPaths={editPaths}
                />
                <ReviewPassengers
                    passengers={passengers}
                    editPath={editPaths.passengers}
                    total={total}
                />
            </div>
        </section>
    );
}
