import type { ReactElement } from 'react';

import { priceLabel } from '../../../shared/lib/price-label';
import { OfferSelectButton, RatedOfferCard } from '../../../shared/ui/offer-card';
import luggage from '../assets/offers/luggage.svg?no-inline';
import seats from '../assets/offers/seats.svg?no-inline';
import { transferPrice } from '../model/offer-options';
import type { FlightOffer, TransferOffer } from '../model/offer-options';
import styles from './TripOffers.module.css';

interface OfferChoice {
    selected: boolean;
    onSelect: () => void;
}

export function FlightCard({
    offer,
    selected,
    onSelect,
}: OfferChoice & { offer: FlightOffer }): ReactElement {
    return (
        <article className={styles.flightCard} data-selected={selected}>
            <header className={styles.row}>
                <div className={styles.carriers}>
                    {offer.carriers.map(({ name, logo }) => (
                        <img key={name} src={logo} alt={name} width={35} height={35} />
                    ))}
                </div>
                <strong className={styles.price}>{priceLabel(offer.price)}</strong>
            </header>
            {offer.legs.map((leg, index) => (
                <div className={styles.leg} key={leg.departure.time}>
                    <div className={styles.legTimes}>
                        <p>
                            {leg.departure.time}–{leg.arrival.time}
                        </p>
                        <div>
                            <p>{leg.duration}</p>
                            <p className={styles.muted}>Прямой рейс</p>
                        </div>
                    </div>
                    <div className={styles.details}>
                        <p>{leg.dates}</p>
                        <p>{leg.route}</p>
                    </div>
                    <div className={styles.cardBottom}>
                        {leg.baggage ? (
                            <p>
                                Багаж 20 кг <span className={styles.muted}>× 1</span>
                            </p>
                        ) : (
                            <p className={styles.muted}>Багаж платный</p>
                        )}
                        {index === offer.legs.length - 1 && (
                            <OfferSelectButton selected={selected} onSelect={onSelect} />
                        )}
                    </div>
                </div>
            ))}
        </article>
    );
}

export function TransferCard({
    offer,
    passengers,
    roundTrip,
    ...choice
}: OfferChoice & { offer: TransferOffer; passengers: number; roundTrip: boolean }): ReactElement {
    const capacity = offer.shuttle ? passengers : offer.seats;
    const fits = passengers <= capacity;

    return (
        <RatedOfferCard
            title={offer.title}
            image={offer.image}
            largeImage
            rating={offer.rating}
            reviews={offer.reviews}
            price={transferPrice(offer, passengers, roundTrip)}
            selected={choice.selected}
            action={<OfferSelectButton {...choice} disabled={!fits} />}
        >
            <div className={styles.details}>
                <p>{offer.description}</p>
                <p>
                    {offer.shuttle
                        ? `${priceLabel(transferPrice(offer, 1, roundTrip))} / место × ${passengers}`
                        : 'Стоимость за автомобиль'}
                </p>
            </div>
            <div className={styles.features}>
                <span>
                    <img src={seats} width={17} height={17} alt="" />
                    {offer.shuttle ? `${capacity} мест` : `1–${capacity} чел`}
                </span>
                <span>
                    <img src={luggage} width={17} height={17} alt="" />
                    {capacity} мест багажа
                </span>
            </div>
            {!fits && <p className={styles.muted}>Недостаточно мест для вашей группы</p>}
        </RatedOfferCard>
    );
}
