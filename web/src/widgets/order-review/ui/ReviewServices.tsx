import type { ReactElement } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import transferLogo from '../assets/transfer-logo.png';
import type { ReviewServices as Services, ReviewTransfer } from '../model/review';
import { ReviewFlightTicket } from './ReviewFlightTicket';
import { ReviewRouteCard } from './ReviewRouteCard';
import { ReviewSection } from './ReviewSection';
import routeStyles from './ReviewRouteCard.module.css';
import styles from './OrderReview.module.css';

function TransferTicket({
    transfer,
    returnLeg = false,
}: {
    transfer: ReviewTransfer;
    returnLeg?: boolean;
}): ReactElement {
    const capacity = transfer.shuttle ? `Мест: ${transfer.seats}` : `1–${transfer.seats}\u00a0чел.`;

    return (
        <ReviewRouteCard
            returnLeg={returnLeg}
            logo={transferLogo}
            cost={
                returnLeg ? (
                    <span className={routeStyles.included}>Входит в стоимость трансфера</span>
                ) : (
                    <strong className={routeStyles.price}>{priceLabel(transfer.price)}</strong>
                )
            }
            details={`${capacity} · Мест багажа: ${transfer.seats}`}
        >
            <div className={`${routeStyles.times} ${routeStyles.transferRoute}`}>
                <strong>{returnLeg ? 'Отель' : 'Аэропорт'}</strong>
                <div className={routeStyles.routeLine}>{transfer.title}</div>
                <strong>{returnLeg ? 'Аэропорт' : 'Отель'}</strong>
            </div>
        </ReviewRouteCard>
    );
}

export function ReviewServices({ services }: { services: Services }): ReactElement {
    const { flight, hotel, transfer, insurance } = services;
    const ticketPrice = flight.price / (flight.travelers * flight.legs.length);

    return (
        <div className={styles.services}>
            <ReviewSection title="Перелёт">
                {flight.legs.map((leg, index) => (
                    <ReviewFlightTicket
                        key={leg.departure.time}
                        leg={leg}
                        carrier={flight.carriers[index]}
                        price={ticketPrice}
                        cabin={flight.cabin}
                        returnLeg={index > 0}
                    />
                ))}
            </ReviewSection>
            <ReviewSection title="Проживание">
                <div className={styles.card}>
                    <div className={styles.row}>
                        <h4>{hotel.title}</h4>
                        <strong className={styles.price}>{priceLabel(hotel.price)}</strong>
                    </div>
                    <p className={styles.muted}>
                        {hotel.city} · {hotel.stars}★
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
                <ReviewSection title="Трансфер">
                    <TransferTicket transfer={transfer} />
                    {transfer.roundTrip && <TransferTicket transfer={transfer} returnLeg />}
                </ReviewSection>
            )}
            {insurance && (
                <ReviewSection title="Страхование">
                    <div className={styles.card}>
                        <div className={styles.row}>
                            <h4>{insurance.activity}</h4>
                            <strong className={styles.price}>{priceLabel(insurance.price)}</strong>
                        </div>
                        <dl className={styles.attributes}>
                            <div>
                                <dt>Страховое покрытие</dt>
                                <dd>{insurance.coverage}</dd>
                            </div>
                            <div>
                                <dt>Базовый полис</dt>
                                <dd>{priceLabel(insurance.basePrice)}</dd>
                            </div>
                            {insurance.options.map((option) => (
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
