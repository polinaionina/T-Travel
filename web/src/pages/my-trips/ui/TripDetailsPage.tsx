import { useState } from 'react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { parseOrderSummary } from '../../../entities/order';
import type { OrderComponentType } from '../../../entities/order';
import { priceLabel } from '../../../shared/lib/price-label';
import { homePath } from '../../../shared/routes';
import { Button } from '../../../shared/ui/button';
import { LoadingMessage } from '../../../shared/ui/LoadingMessage';
import { orderStatusLabel, tripDatesLabel } from '../model/trip-cards';
import { useTripDetails } from '../model/useTripDetails';
import styles from './MyTripsPage.module.css';

const componentNames: Record<OrderComponentType, string> = {
    FLIGHT: 'Перелёт',
    HOTEL: 'Проживание',
    TRANSFER: 'Трансфер',
    INSURANCE: 'Страховка',
};

const componentStatuses = new Map([
    ['PENDING', 'Ожидает бронирования'],
    ['RESERVING', 'Резервируется'],
    ['RESERVED', 'Зарезервировано'],
    ['CONFIRMED', 'Подтверждено'],
    ['FAILED', 'Не подтверждено'],
    ['UNKNOWN', 'Статус уточняется'],
    ['COMPENSATING', 'Отменяется'],
    ['CANCELLED', 'Отменено'],
]);

function offerName(offer: unknown): string | undefined {
    if (!offer || typeof offer !== 'object') return;
    for (const key of ['name', 'hotelName', 'flightNumber', 'transportType', 'programName']) {
        const value: unknown = Reflect.get(offer, key);
        if (typeof value === 'string' && value.trim()) return value;
    }
}

export function TripDetailsPage({ orderId }: { orderId: number }): ReactElement {
    const { order, error, updating, canCancel, refresh, cancel } = useTripDetails(orderId);
    const [confirming, setConfirming] = useState(false);
    const summary = order && parseOrderSummary(order);

    return (
        <section className={styles.page}>
            <Link to={homePath}>К моим поездкам</Link>
            <header>
                <h1>{summary?.title ?? `Поездка №${orderId}`}</h1>
                {summary?.destination && (
                    <p className={styles.description}>{summary.destination}</p>
                )}
                {summary && <p className={styles.description}>{tripDatesLabel(summary)}</p>}
            </header>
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
                <div className={styles.detailsCard}>
                    <dl className={styles.detailsList}>
                        <div>
                            <dt>Статус</dt>
                            <dd aria-live="polite">{orderStatusLabel(order.status)}</dd>
                        </div>
                        <div>
                            <dt>Сумма заказа</dt>
                            <dd>{priceLabel(order.totalPrice / 100)}</dd>
                        </div>
                    </dl>
                    {order.failureReason && <p role="status">{order.failureReason}</p>}
                    <h2>Состав поездки</h2>
                    {order.components.length === 0 ? (
                        <p>Услуги ещё не выбраны</p>
                    ) : (
                        <ul className={styles.detailsList}>
                            {order.components.map((component) => (
                                <li key={component.id ?? component.type}>
                                    <div>
                                        <strong>{componentNames[component.type]}</strong>
                                        <span>{offerName(component.offer)}</span>
                                    </div>
                                    <div>
                                        <span>
                                            {componentStatuses.get(component.status) ??
                                                'Статус уточняется'}
                                        </span>
                                        {component.price !== undefined && (
                                            <span>{priceLabel(component.price / 100)}</span>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                    {updating && <p role="status">Обновляем статус заказа…</p>}
                    {canCancel && (
                        <div className={styles.errorState}>
                            {confirming ? (
                                <>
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
                                </>
                            ) : (
                                <Button variant="secondary" onClick={() => setConfirming(true)}>
                                    Отменить поездку
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
