import type { ReactElement } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import type {
    BookingService,
    BookingStatus,
    ReviewBooking,
    ReviewServices as Services,
    ReviewTransfer,
} from '../model/review';
import { ReviewFlightTicket } from './ReviewFlightTicket';
import { ReviewSection } from './ReviewSection';
import routeStyles from './ReviewRouteCard.module.css';
import styles from './OrderReview.module.css';

const transferDate = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
});

function TransferTicket({
    transfer,
    leg,
    returnLeg,
}: {
    transfer: ReviewTransfer;
    leg: ReviewTransfer['legs'][number];
    returnLeg: boolean;
}): ReactElement {
    const capacity = transfer.shuttle ? `Мест: ${transfer.seats}` : `1–${transfer.seats}\u00a0чел.`;
    const hours = Math.floor((leg.durationMinutes ?? 0) / 60);
    const minutes = (leg.durationMinutes ?? 0) % 60;
    const duration =
        leg.durationMinutes === undefined
            ? undefined
            : leg.durationMinutes <= 60
              ? `${leg.durationMinutes} мин`
              : [`${hours}ч`, minutes ? `${minutes}м` : ''].filter(Boolean).join(' ');

    return (
        <section className={routeStyles.group}>
            <div className={routeStyles.ticket}>
                <header className={routeStyles.transferHeader}>
                    <h4 className={routeStyles.direction}>{returnLeg ? 'Обратно' : 'Туда'}</h4>
                    <strong className={routeStyles.price}>{priceLabel(leg.price)}</strong>
                </header>
                <p className={routeStyles.vehicle}>{transfer.title}</p>
                {!leg.arrival && (
                    <time dateTime={leg.departure}>
                        {transferDate.format(new Date(leg.departure))}
                    </time>
                )}
                <div className={`${routeStyles.times} ${routeStyles.transferRoute}`}>
                    <div className={routeStyles.transferStop}>
                        {leg.arrival && (
                            <time dateTime={leg.departure}>{leg.departure.slice(11)}</time>
                        )}
                        <p>{leg.from}</p>
                    </div>
                    <div className={routeStyles.routeLine}>{duration}</div>
                    <div className={routeStyles.transferStop}>
                        {leg.arrival && <time dateTime={leg.arrival}>{leg.arrival.slice(11)}</time>}
                        <p>{leg.to}</p>
                    </div>
                </div>
                <p className={routeStyles.fare}>
                    {capacity}
                    {transfer.demo && ` · Багаж: до ${transfer.seats}`}
                    {leg.luggage && ` · ${leg.luggage}`}
                </p>
            </div>
        </section>
    );
}

export function ReviewServices({
    services,
    booking,
    status,
}: {
    services: Services;
    booking: ReviewBooking;
    status: (service: BookingService) => BookingStatus;
}): ReactElement {
    const { flight, hotel, transfer, insurance } = services;
    const ticketPrice = flight.price / (flight.travelers * flight.legs.length);

    return (
        <div className={styles.services}>
            <ReviewSection
                title="Перелёт"
                status={status('flight')}
                editPath={booking.editPaths.flight}
            >
                {flight.legs.map((leg, index) => (
                    <ReviewFlightTicket
                        key={leg.fare?.offerId ?? index}
                        leg={leg}
                        carrier={flight.carriers[index]}
                        showCarrier={
                            flight.carriers.findIndex(
                                ({ name }) => name === flight.carriers[index]?.name,
                            ) === index
                        }
                        price={leg.fare?.price ?? ticketPrice}
                        cabin={flight.cabin}
                        returnLeg={index > 0}
                    />
                ))}
            </ReviewSection>
            <ReviewSection
                title="Проживание"
                status={status('hotel')}
                editPath={booking.editPaths.hotel}
            >
                <div className={styles.card}>
                    <div className={styles.row}>
                        <h4>{hotel.title}</h4>
                        <strong className={styles.price}>{priceLabel(hotel.price)}</strong>
                    </div>
                    <p className={styles.muted}>
                        {hotel.city}
                        {hotel.stars !== undefined && ` · ${hotel.stars}★`}
                    </p>
                    <dl className={styles.attributes}>
                        {hotel.room && (
                            <div>
                                <dt>Номер</dt>
                                <dd>{hotel.room}</dd>
                            </div>
                        )}
                        <div>
                            <dt>Проживание</dt>
                            <dd>{hotel.nights}</dd>
                        </div>
                        <div>
                            <dt>Условия тарифа</dt>
                            <dd>Бесплатная отмена</dd>
                        </div>
                    </dl>
                </div>
            </ReviewSection>
            {transfer && (
                <ReviewSection
                    title="Трансфер"
                    status={status('transfer')}
                    editPath={booking.editPaths.transfer}
                >
                    {transfer.legs.map((leg, index) => (
                        <TransferTicket
                            key={leg.from}
                            transfer={transfer}
                            leg={leg}
                            returnLeg={index > 0}
                        />
                    ))}
                </ReviewSection>
            )}
            {insurance && (
                <ReviewSection
                    title="Страхование"
                    status={status('insurance')}
                    editPath={booking.editPaths.insurance}
                >
                    <div className={styles.card}>
                        <div className={styles.row}>
                            <h4>{insurance.title}</h4>
                            <strong className={styles.price}>{priceLabel(insurance.price)}</strong>
                        </div>
                        <dl className={styles.attributes}>
                            <div>
                                <dt>Страховое покрытие</dt>
                                <dd>{insurance.coverage}</dd>
                            </div>
                            {insurance.basePrice !== undefined && (
                                <div>
                                    <dt>Базовый полис</dt>
                                    <dd>{priceLabel(insurance.basePrice)}</dd>
                                </div>
                            )}
                            {insurance.options?.map((option) => (
                                <div key={option.id}>
                                    <dt>{option.title}</dt>
                                    <dd>+{priceLabel(option.price)}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </ReviewSection>
            )}
        </div>
    );
}
