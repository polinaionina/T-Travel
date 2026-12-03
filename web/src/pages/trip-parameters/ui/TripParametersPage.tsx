import { useState } from 'react';
import type { ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router';

import { createTripView, tripViewParam } from '../../../shared/routes';
import {
    cabins,
    cities,
    dateLabel,
    readTripParameters,
    tripParametersQuery,
} from '../model/trip-parameters';
import { DestinationCard } from './DestinationCard';
import { TripForm } from './TripForm';
import styles from './TripParametersPage.module.css';

export function TripParametersPage(): ReactElement {
    const [query, setQuery] = useSearchParams();
    const [parameters, setParameters] = useState(() => readTripParameters(query));

    function search(): void {
        const next = tripParametersQuery(parameters);
        next.set(tripViewParam, createTripView);
        next.set('step', 'flight');
        setQuery(next);
    }

    const trip = query.get('step') === 'flight' ? readTripParameters(query) : null;
    if (trip?.from && trip.to && trip.dates.start) {
        const edit = new URLSearchParams(query);
        edit.delete('step');
        const { adults, children, infants } = trip.passengers;
        return (
            <section className={styles.page}>
                <h1>Выбор предложений</h1>
                <p className={styles.intro}>
                    {cities[trip.from]} {trip.dates.kind === 'round-trip' ? '↔' : '→'}{' '}
                    {cities[trip.to]} · {dateLabel(trip.dates)} · {adults + children + infants}{' '}
                    пасс, {cabins[trip.cabin].toLowerCase()}
                </p>
                <div>
                    <Link to={`?${edit}`}>← К параметрам поездки</Link>
                </div>
            </section>
        );
    }

    return (
        <section className={styles.page}>
            <div>
                <h1>Куда отправимся?</h1>
                <p className={styles.intro}>
                    Соберите перелёт, отель и всё необходимое для путешествия в одном заказе
                </p>
            </div>
            <div className={styles.columns}>
                <TripForm value={parameters} onChange={setParameters} onSearch={search} />
                {(!parameters.to || parameters.to === 'IST') && <DestinationCard />}
            </div>
        </section>
    );
}
