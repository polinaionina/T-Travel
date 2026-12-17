import type { ReactElement, ReactNode } from 'react';

import styles from './OrderReview.module.css';

export function RouteDirection({
    from,
    to,
    roundTrip,
}: {
    from: string;
    to: string;
    roundTrip: boolean;
}): ReactElement {
    return (
        <>
            {from}{' '}
            <span
                className={styles.routeArrow}
                data-direction={roundTrip ? 'both' : 'right'}
                role="img"
                aria-label={roundTrip ? 'туда и обратно' : 'в одну сторону'}
            />{' '}
            {to}
        </>
    );
}

export function TripHeading({
    route,
    description,
    as: Heading = 'h2',
}: {
    route: ReactNode;
    description?: string;
    as?: 'h1' | 'h2';
}): ReactElement {
    return (
        <div className={styles.trip}>
            <Heading>{route}</Heading>
            {description && <p>{description}</p>}
        </div>
    );
}
