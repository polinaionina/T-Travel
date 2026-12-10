import type { ReactElement, ReactNode } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import check from '../assets/check.svg?no-inline';
import transferLogo from '../assets/transfer-logo.png';
import type { EditPaths, ReviewServices as Services, ReviewTransfer } from '../model/review';
import { ReviewEditLink } from './ReviewEditLink';
import { ReviewFlightTicket } from './ReviewFlightTicket';
import { ReviewRouteCard } from './ReviewRouteCard';
import routeStyles from './ReviewRouteCard.module.css';
import styles from './OrderReview.module.css';

function Service({
    title,
    editPath,
    children,
}: {
    title: string;
    editPath: string;
    children: ReactNode;
}): ReactElement {
    return (
        <section className={styles.service}>
            <header className={styles.serviceHeader}>
                <div>
                    <h3>{title}</h3>
                    <ReviewEditLink to={editPath} label={`Изменить: ${title}`} />
                </div>
                <span className={styles.badge}>
                    <img src={check} alt="" width={14} height={12} />
                    Выбрано
                </span>
            </header>
            {children}
        </section>
    );
}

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

interface ReviewServicesProps {
    services: Services;
    tripDescription: string;
    editPaths: EditPaths;
}

export function ReviewServices({
    services,
    tripDescription,
    editPaths,
}: ReviewServicesProps): ReactElement {
    const { flight, hotel, transfer, insurance } = services;
    const ticketPrice = flight.price / (flight.travelers * flight.legs.length);

    return (
        <div className={styles.services}>
            <Service title="Перелёт" editPath={editPaths.flight}>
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
            </Service>
            <Service title="Проживание" editPath={editPaths.hotel}>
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
            </Service>
            {transfer && (
                <Service title="Трансфер" editPath={editPaths.transfer}>
                    <TransferTicket transfer={transfer} />
                    {transfer.roundTrip && <TransferTicket transfer={transfer} returnLeg />}
                </Service>
            )}
            {insurance && (
                <Service title="Страхование" editPath={editPaths.insurance}>
                    <div className={styles.card}>
                        <div className={styles.row}>
                            <h4>Полис для путешествия</h4>
                            <strong className={styles.price}>{priceLabel(insurance.price)}</strong>
                        </div>
                        <p className={styles.muted}>
                            {insurance.destination} · {tripDescription}
                        </p>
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
                </Service>
            )}
        </div>
    );
}
