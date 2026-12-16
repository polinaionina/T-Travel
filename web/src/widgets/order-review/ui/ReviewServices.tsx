import type { ReactElement } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import type {
    BookingService,
    BookingStatus,
    ReviewBooking,
    ReviewHotel,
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

function HotelDetails({ hotel }: { hotel: ReviewHotel }): ReactElement {
    const fields = [
        ['Проживание', hotel.nights],
        ['Адрес', [hotel.city, hotel.address].filter(Boolean).join(', ')],
        ['Удобства', hotel.amenities?.join(', ')],
        ['Условия отмены', hotel.cancellation],
    ];

    return (
        <div className={styles.card}>
            <div className={styles.row}>
                <h4>{hotel.title}</h4>
                <strong className={styles.price}>{priceLabel(hotel.price)}</strong>
            </div>
            <dl className={styles.attributes}>
                {fields.map(
                    ([label, value]) =>
                        value && (
                            <div key={label}>
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ),
                )}
            </dl>
        </div>
    );
}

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
                    <time dateTime={leg.departure.slice(0, 10)}>
                        {transferDate.format(new Date(leg.departure.slice(0, 10)))}
                    </time>
                )}
                <div className={`${routeStyles.times} ${routeStyles.transferRoute}`}>
                    <div className={routeStyles.transferStop}>
                        {leg.departure.includes('T') && (
                            <time dateTime={leg.departure}>{leg.departure.slice(11, 16)}</time>
                        )}
                        <p>{leg.from}</p>
                    </div>
                    <div className={routeStyles.routeLine}>{duration}</div>
                    <div className={routeStyles.transferStop}>
                        {leg.arrival && (
                            <time dateTime={leg.arrival}>{leg.arrival.slice(11, 16)}</time>
                        )}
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
    onRemove,
}: {
    services: Services;
    booking: ReviewBooking;
    status: (service: BookingService) => BookingStatus | undefined;
    onRemove?: (service: BookingService) => void;
}): ReactElement {
    const { flight, hotel, transfer, insurance } = services;
    const removeTransfer = onRemove ? (): void => onRemove('transfer') : undefined;
    const removeInsurance = onRemove ? (): void => onRemove('insurance') : undefined;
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
                <HotelDetails hotel={hotel} />
            </ReviewSection>
            {transfer && (
                <ReviewSection
                    title="Трансфер"
                    status={status('transfer')}
                    editPath={booking.editPaths.transfer}
                    onRemove={removeTransfer}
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
                    onRemove={removeInsurance}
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
                            {insurance.activity && (
                                <div>
                                    <dt>Тип отдыха</dt>
                                    <dd>{insurance.activity}</dd>
                                </div>
                            )}
                            {insurance.basePrice !== undefined && (
                                <div>
                                    <dt>Базовый полис</dt>
                                    <dd>{priceLabel(insurance.basePrice)}</dd>
                                </div>
                            )}
                            {insurance.options
                                ?.filter(({ price }) => price !== undefined)
                                .map((option) => (
                                    <div key={option.id}>
                                        <dt>{option.title}</dt>
                                        {option.price !== undefined && (
                                            <dd>+{priceLabel(option.price)}</dd>
                                        )}
                                    </div>
                                ))}
                            {insurance.options?.some(({ price }) => price === undefined) && (
                                <div>
                                    <dt>Дополнительные опции</dt>
                                    <dd>
                                        {insurance.options
                                            .filter(({ price }) => price === undefined)
                                            .map(({ title }) => title)
                                            .join(', ')}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </ReviewSection>
            )}
        </div>
    );
}
