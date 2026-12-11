import { useState } from 'react';
import type { ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import { createTripView, tripViewParam } from '../../../shared/routes';
import { isPlannedTrip } from '../model/offer-options';
import { readTripParameters, tripParametersQuery } from '../model/trip-parameters';
import type { TripParameters } from '../model/trip-parameters';
import { DestinationCard } from './DestinationCard';
import { TripForm } from './TripForm';
import { TripOffers } from './TripOffers';
import styles from './TripParametersPage.module.css';

export function TripParametersPage({ userId }: { userId?: string }): ReactElement {
    const [query, setQuery] = useSearchParams();
    const trip = readTripParameters(query);

    function search(parameters: TripParameters): void {
        const next = tripParametersQuery(parameters);
        next.set(tripViewParam, createTripView);
        next.set('step', 'flight');
        setQuery(next);
    }

    if (query.has('step') && isPlannedTrip(trip)) {
        return (
            <TripOffers
                key={tripParametersQuery(trip).toString()}
                trip={trip}
                userId={userId}
                query={query}
                onChange={setQuery}
            />
        );
    }

    return <TripParametersForm key={query.toString()} initial={trip} onSearch={search} />;
}

function TripParametersForm({
    initial,
    onSearch,
}: {
    initial: TripParameters;
    onSearch: (parameters: TripParameters) => void;
}): ReactElement {
    const [parameters, setParameters] = useState(initial);

    return (
        <section className={styles.page}>
            <div>
                <h1>Куда отправимся?</h1>
                <p className={styles.intro}>
                    Соберите перелёт, отель и всё необходимое для путешествия в одном заказе
                </p>
            </div>
            <div className={styles.columns}>
                <TripForm
                    value={parameters}
                    onChange={setParameters}
                    onSearch={() => onSearch(parameters)}
                />
                <DestinationCard />
            </div>
        </section>
    );
}
