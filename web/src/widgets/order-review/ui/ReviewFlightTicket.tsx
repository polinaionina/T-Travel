import type { ReactElement } from 'react';

import { flightBaggageLabel } from '../../../entities/flight-offer/flight-offer';
import { priceLabel } from '../../../shared/lib/price-label';
import type { ReviewFlight } from '../model/review';
import { ReviewRouteCard } from './ReviewRouteCard';
import styles from './ReviewRouteCard.module.css';

type Leg = ReviewFlight['legs'][number];

const flightDate = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
});
const flightWeekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', timeZone: 'UTC' });

function FlightEndpointDetails({ endpoint }: { endpoint: Leg['departure'] }): ReactElement {
    const date = new Date(endpoint.date);

    return (
        <div>
            <time dateTime={endpoint.date}>
                {flightDate.format(date)}, {flightWeekday.format(date)}
            </time>
            <p>{endpoint.city}</p>
            <p>
                {endpoint.airport} ({endpoint.code})
            </p>
        </div>
    );
}

interface ReviewFlightTicketProps {
    leg: Leg;
    carrier?: ReviewFlight['carriers'][number];
    price?: number;
    cabin: string;
    returnLeg: boolean;
}

export function ReviewFlightTicket({
    leg,
    carrier,
    price,
    cabin,
    returnLeg,
}: ReviewFlightTicketProps): ReactElement {
    const { departure, arrival, durationMinutes } = leg;
    const fareDetails = [flightBaggageLabel(leg), cabin].filter(Boolean).join(' · ');
    return (
        <ReviewRouteCard
            returnLeg={returnLeg}
            logo={carrier?.logo}
            cost={
                price !== undefined && (
                    <strong className={styles.price} title="За одного пассажира за один перелёт">
                        {priceLabel(price)}
                    </strong>
                )
            }
            details={
                <>
                    {fareDetails && <p>{fareDetails}</p>}
                    {leg.fare?.refundConditions && <p>{leg.fare.refundConditions}</p>}
                </>
            }
        >
            <div className={styles.leg}>
                <div className={styles.flightRoute}>
                    <div className={styles.times}>
                        <time dateTime={`${departure.date}T${departure.time}`}>
                            {departure.time}
                        </time>
                        <div className={styles.routeLine}>{carrier?.name}</div>
                        <time dateTime={`${arrival.date}T${arrival.time}`}>{arrival.time}</time>
                    </div>
                    <div className={styles.endpoints}>
                        <FlightEndpointDetails endpoint={departure} />
                        <FlightEndpointDetails endpoint={arrival} />
                    </div>
                </div>
                <div className={styles.flightInfo}>
                    <p className={styles.duration}>
                        {Math.floor(durationMinutes / 60)}ч {durationMinutes % 60}м
                    </p>
                    {carrier?.flightNumber && <p>Рейс {carrier.flightNumber}</p>}
                </div>
            </div>
        </ReviewRouteCard>
    );
}
