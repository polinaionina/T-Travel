import type { ReactElement } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import dot from '../assets/separator-dot.svg?no-inline';
import type { ReviewFlight } from '../model/review';
import styles from './ReviewFlightTicket.module.css';

interface ReviewFlightTicketProps {
    leg: ReviewFlight['legs'][number];
    carrier?: ReviewFlight['carriers'][number];
    price: number;
    cabin: string;
    arrow: string;
    returnLeg: boolean;
}

export function ReviewFlightTicket({
    leg,
    carrier,
    price,
    cabin,
    arrow,
    returnLeg,
}: ReviewFlightTicketProps): ReactElement {
    const formattedPrice = priceLabel(price);

    return (
        <section className={styles.group}>
            <h4 className={styles.direction}>{returnLeg ? 'Обратно' : 'Туда'}</h4>
            <div className={styles.ticket}>
                <div className={styles.header}>
                    {carrier && (
                        <img
                            className={styles.logo}
                            data-return={returnLeg}
                            src={carrier.logo}
                            alt=""
                            width={30}
                            height={30}
                        />
                    )}
                    <strong className={styles.price} title="За одного пассажира за один перелёт">
                        {formattedPrice}
                    </strong>
                </div>
                {carrier && (
                    <p className={styles.carrier}>
                        {carrier.name}
                        {carrier.flightNumber && (
                            <>
                                {' '}
                                <strong>{carrier.flightNumber}</strong>
                            </>
                        )}
                    </p>
                )}
                <div className={styles.journey}>
                    <div className={styles.station}>
                        <strong>{leg.departure.code}</strong>
                        <time>{leg.departure.time}</time>
                    </div>
                    <div className={styles.route}>
                        <img src={arrow} alt="" />
                        <span>{leg.duration}</span>
                    </div>
                    <div className={styles.station}>
                        <strong>{leg.arrival.code}</strong>
                        <time>{leg.arrival.time}</time>
                    </div>
                </div>
                <ul className={styles.details}>
                    <li>
                        {leg.baggage ? (
                            <>
                                <span className={styles.baggage}>Багаж 20&nbsp;кг</span>
                                {' ×\u00a01'}
                            </>
                        ) : (
                            'Багаж платный'
                        )}
                    </li>
                    <li>
                        <img src={dot} alt="" width={4} height={4} />
                        Прямой
                    </li>
                    <li>
                        <img src={dot} alt="" width={4} height={4} />
                        {cabin}
                    </li>
                </ul>
            </div>
        </section>
    );
}
