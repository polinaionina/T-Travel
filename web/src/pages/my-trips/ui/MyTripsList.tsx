import type { ReactElement } from 'react';
import { Link } from 'react-router';

import type { OrderSummary } from '../../../entities/order';
import { tripDetailsPath } from '../../../shared/routes';
import { groupTrips } from '../model/trip-cards';
import type { TripCardData } from '../model/trip-cards';
import styles from './MyTripsList.module.css';

interface TripsSectionProps {
    title: string;
    trips: TripCardData[];
}

function TripsSection({ title, trips }: TripsSectionProps): ReactElement | null {
    if (trips.length === 0) return null;

    return (
        <section className={styles.section}>
            <h2 className={styles.heading}>{title}</h2>
            <ul className={styles.list}>
                {trips.map((trip) => (
                    <li key={trip.id}>
                        <Link className={styles.card} to={tripDetailsPath(trip.id)}>
                            <h3 className={styles.title}>{trip.title}</h3>
                            {trip.destination && (
                                <p className={styles.detail}>{trip.destination}</p>
                            )}
                            <p className={styles.detail}>{trip.dates}</p>
                            <p className={styles.status}>{trip.status}</p>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export function MyTripsList({ orders }: { orders: OrderSummary[] }): ReactElement {
    const { upcoming, past } = groupTrips(orders);

    return (
        <>
            <TripsSection title="Предстоящие поездки" trips={upcoming} />
            <TripsSection title="Прошедшие поездки" trips={past} />
        </>
    );
}
