import type { ReactElement, ReactNode } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import check from '../assets/check.svg?no-inline';
import dot from '../assets/separator-dot.svg?no-inline';
import flightRoute from '../assets/flight-route.svg?no-inline';
import returnRoute from '../assets/return-route.svg?no-inline';
import transferLogo from '../assets/transfer-logo.png';
import transferRoute from '../assets/transfer-route.svg?no-inline';
import type { EditPaths, ReviewServices as Services } from '../model/review';
import { ReviewEditLink } from './ReviewEditLink';
import { ReviewFlightTicket } from './ReviewFlightTicket';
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

function Journey({
    from,
    to,
    departure,
    arrival,
    duration,
    image,
}: {
    from: string;
    to: string;
    departure?: string;
    arrival?: string;
    duration?: string;
    image: string;
}): ReactElement {
    return (
        <div className={styles.journey}>
            <div className={styles.station}>
                <strong>{from}</strong>
                {departure && <span>{departure}</span>}
            </div>
            <div className={styles.rail}>
                <img src={image} alt="" />
                {duration && <span>{duration}</span>}
            </div>
            <div className={styles.station}>
                <strong>{to}</strong>
                {arrival && <span>{arrival}</span>}
            </div>
        </div>
    );
}

function Highlights({ items }: { items: string[] }): ReactElement {
    return (
        <ul className={styles.highlights}>
            {items.map((item, index) => (
                <li key={item}>
                    {index > 0 && <img src={dot} alt="" width={4} height={4} />}
                    {item}
                </li>
            ))}
        </ul>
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
                        arrow={index === 0 ? flightRoute : returnRoute}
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
                    <h4>Туда</h4>
                    <div className={styles.card}>
                        <div className={styles.row}>
                            <img
                                className={styles.logo}
                                src={transferLogo}
                                alt=""
                                width={30}
                                height={30}
                            />
                            <strong className={styles.price}>{priceLabel(transfer.price)}</strong>
                        </div>
                        <p>{transfer.title}</p>
                        <Journey from="Аэропорт" to="Отель" image={transferRoute} />
                        <Highlights
                            items={[
                                transfer.shuttle
                                    ? `Мест: ${transfer.seats}`
                                    : `1–${transfer.seats}\u00a0чел.`,
                                `Мест багажа: ${transfer.seats}`,
                            ]}
                        />
                    </div>
                    {transfer.roundTrip && (
                        <>
                            <h4>Обратно</h4>
                            <div className={styles.card}>
                                <div className={styles.row}>
                                    <img
                                        className={styles.logo}
                                        src={transferLogo}
                                        alt=""
                                        width={30}
                                        height={30}
                                    />
                                    <span className={styles.muted}>
                                        Входит в стоимость трансфера
                                    </span>
                                </div>
                                <p>{transfer.title}</p>
                                <Journey from="Отель" to="Аэропорт" image={transferRoute} />
                            </div>
                        </>
                    )}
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
