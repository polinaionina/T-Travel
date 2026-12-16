import { useState } from 'react';
import type { ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import { createTripView, tripViewParam } from '../../../shared/routes';
import { Button } from '../../../shared/ui/button';
import { LoadingMessage } from '../../../shared/ui/LoadingMessage';
import type { TripCity } from '../model/cities';
import { planTrip } from '../model/offer-options';
import { readTripParameters, tripParametersQuery } from '../model/trip-parameters';
import type { TripParameters } from '../model/trip-parameters';
import { useCities } from '../model/useCities';
import { DestinationCard } from './DestinationCard';
import { TripForm } from './TripForm';
import { TripOffers } from './TripOffers';
import styles from './TripParametersPage.module.css';

export function TripParametersPage({ userId }: { userId?: string }): ReactElement {
    const [query, setQuery] = useSearchParams();
    const { state, retry } = useCities();

    if (state.status !== 'ready') {
        return (
            <section className={styles.page}>
                <h1>Куда отправимся?</h1>
                {state.status === 'loading' ? (
                    <LoadingMessage>Загружаем города…</LoadingMessage>
                ) : (
                    <div>
                        <p role="alert">Не удалось загрузить список городов</p>
                        <Button variant="secondary" onClick={retry}>
                            Повторить
                        </Button>
                    </div>
                )}
            </section>
        );
    }

    const cities = state.cities;
    const trip = readTripParameters(query, cities);

    function search(parameters: TripParameters): void {
        const next = tripParametersQuery(parameters);
        next.set(tripViewParam, createTripView);
        next.set('step', 'flight');
        setQuery(next);
    }

    const planned = query.has('step') && planTrip(trip, cities);
    if (planned) {
        return (
            <TripOffers
                key={tripParametersQuery(trip).toString()}
                trip={planned}
                userId={userId}
                query={query}
                onChange={setQuery}
            />
        );
    }

    return (
        <TripParametersForm
            key={query.toString()}
            initial={trip}
            cities={cities}
            onSearch={search}
        />
    );
}

function TripParametersForm({
    initial,
    cities,
    onSearch,
}: {
    initial: TripParameters;
    cities: readonly TripCity[];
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
                    cities={cities}
                    onChange={setParameters}
                    onSearch={() => onSearch(parameters)}
                />
                <DestinationCard />
            </div>
        </section>
    );
}
