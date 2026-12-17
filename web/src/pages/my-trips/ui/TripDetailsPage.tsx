import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { getOrderPassengers, parseOrderSummary } from '../../../entities/order';
import type { Passenger } from '../../../entities/passenger';
import { priceLabel } from '../../../shared/lib/price-label';
import { reviewTripLabel } from '../../../shared/lib/review-trip-label';
import type { TripPassengerCounts } from '../../../shared/lib/review-trip-label';
import { homePath } from '../../../shared/routes';
import { Button } from '../../../shared/ui/button';
import { LoadingMessage } from '../../../shared/ui/LoadingMessage';
import {
    BookedServices,
    PassengerDetailsSection,
    RouteDirection,
    TripHeading,
} from '../../../widgets/order-review';
import { tripDatesLabel, tripStatusLabel } from '../model/trip-cards';
import { useTripDetails } from '../model/useTripDetails';
import styles from './MyTripsPage.module.css';

function useTripPassengers(orderId: number) {
    const [passengers, setPassengers] = useState<readonly Passenger[]>();
    const [error, setError] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        void getOrderPassengers(orderId, signal).then(
            (draft) => {
                if (!signal.aborted) setPassengers(draft.passengers);
            },
            () => {
                if (!signal.aborted) setError(true);
            },
        );
        return () => controller.abort();
    }, [orderId, attempt]);

    function retry(): void {
        setError(false);
        setAttempt((value) => value + 1);
    }

    return { passengers, error, retry };
}

function countPassengers(passengers: readonly Passenger[], date: string): TripPassengerCounts {
    const counts = { adults: 0, children: 0, infants: 0 };
    for (const { birthDate } of passengers) {
        const age =
            Number(date.slice(0, 4)) -
            Number(birthDate.slice(0, 4)) -
            Number(date.slice(5) < birthDate.slice(5));
        counts[age < 2 ? 'infants' : age < 12 ? 'children' : 'adults'] += 1;
    }
    return counts;
}

export function TripDetailsPage({ orderId }: { orderId: number }): ReactElement {
    const { order, error, updating, canCancel, refresh, cancel } = useTripDetails(orderId);
    const travelerData = useTripPassengers(orderId);
    const [confirming, setConfirming] = useState(false);
    const summary = order && parseOrderSummary(order);
    const status = summary && tripStatusLabel(summary);
    const start = summary?.dateFrom?.slice(0, 10);
    const end = summary?.dateTo?.slice(0, 10);
    const description =
        start && Number.isFinite(Date.parse(start))
            ? reviewTripLabel({
                  dates: {
                      start,
                      end:
                          end && end >= start && Number.isFinite(Date.parse(end)) ? end : undefined,
                  },
                  passengers:
                      travelerData.passengers && countPassengers(travelerData.passengers, start),
              })
            : summary && tripDatesLabel(summary);
    const title = summary?.title ?? `Поездка №${orderId}`;
    const route = title.split(' — ');
    const returnFlight = order?.components.some(
        ({ type, items }) =>
            type === 'FLIGHT' && items?.some(({ direction }) => direction === 'RETURN'),
    );

    return (
        <section className={styles.page}>
            <Link to={homePath}>К моим поездкам</Link>
            {summary && (
                <TripHeading
                    as="h1"
                    route={
                        route.length === 2 ? (
                            <RouteDirection
                                from={route[0]}
                                to={route[1]}
                                roundTrip={Boolean(returnFlight)}
                            />
                        ) : (
                            title
                        )
                    }
                    description={description}
                />
            )}
            {!order && !error && <LoadingMessage>Загружаем поездку…</LoadingMessage>}
            {error && (
                <div className={styles.errorState}>
                    <p className={styles.feedbackText} role="alert">
                        {error}
                    </p>
                    <Button variant="secondary" onClick={refresh}>
                        Обновить
                    </Button>
                </div>
            )}
            {order && (
                <div className={styles.details}>
                    <BookedServices components={order.components} />
                    <aside
                        className={styles.tripSummary}
                        aria-label="Пассажиры и стоимость поездки"
                    >
                        <PassengerDetailsSection passengers={travelerData.passengers}>
                            {travelerData.error ? (
                                <div className={styles.errorState}>
                                    <p role="alert">Не удалось загрузить данные пассажиров</p>
                                    <Button variant="secondary" onClick={travelerData.retry}>
                                        Повторить
                                    </Button>
                                </div>
                            ) : !travelerData.passengers ? (
                                <LoadingMessage>Загружаем данные пассажиров…</LoadingMessage>
                            ) : travelerData.passengers.length === 0 ? (
                                <p>Пассажиры ещё не добавлены</p>
                            ) : null}
                        </PassengerDetailsSection>
                        <div className={styles.detailsCard}>
                            <dl className={styles.orderTotal}>
                                <dt>Итого</dt>
                                <dd>{priceLabel(order.totalPrice / 100)}</dd>
                            </dl>
                            <p
                                className={
                                    status === 'Запланирована'
                                        ? styles.plannedStatus
                                        : styles.tripStatus
                                }
                                role="status"
                            >
                                {status}
                            </p>
                            {order.failureReason && <p role="status">{order.failureReason}</p>}
                            {updating && <p role="status">Обновляем статус заказа…</p>}
                            {confirming && canCancel ? (
                                <div className={styles.cancelConfirmation}>
                                    <p>Отменить эту поездку?</p>
                                    <div className={styles.detailActions}>
                                        <Button
                                            onClick={() => {
                                                setConfirming(false);
                                                void cancel();
                                            }}
                                        >
                                            Да, отменить
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            onClick={() => setConfirming(false)}
                                        >
                                            Вернуться
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                (canCancel || status === 'Запланирована') && (
                                    <Button
                                        disabled={!canCancel}
                                        onClick={() => setConfirming(true)}
                                    >
                                        Отменить поездку
                                    </Button>
                                )
                            )}
                        </div>
                    </aside>
                </div>
            )}
        </section>
    );
}
