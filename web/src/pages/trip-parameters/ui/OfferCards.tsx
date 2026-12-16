import type { ReactElement } from 'react';

import { flightBaggageLabel } from '../../../entities/flight-offer/flight-offer';
import type { FlightOffer } from '../../../entities/flight-offer/flight-offer';
import { priceLabel } from '../../../shared/lib/price-label';
import { OfferRating, OfferSelectButton, useOfferImage } from '../../../shared/ui/offer-card';
import seats from '../assets/offers/seats.svg?no-inline';
import { transferPrice, transferSchedule, tripDateLabel } from '../model/offer-options';
import type { TransferOffer } from '../model/offer-options';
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
    const carriers = offer.carriers.filter(
        ({ name }, index, all) => all.findIndex((carrier) => carrier.name === name) === index,
    );

    return (
        <article className={styles.itineraryCard} data-selected={selected}>
            <header className={styles.row}>
                <div className={styles.carriers}>
                    {carriers.map(({ name, logo }) =>
                        logo ? (
                            <img key={name} src={logo} alt={name} width={35} height={35} />
                        ) : (
                            <span key={name}>{name}</span>
                        ),
                    )}
                </div>
                <strong className={styles.price}>{priceLabel(offer.price)}</strong>
            </header>
            {offer.legs.map((leg, index) => {
                const baggageLabel = leg.fare && flightBaggageLabel(leg);
                return (
                    <div className={styles.leg} key={leg.fare?.offerId ?? index}>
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
                            {leg.fare && <p>Рейс {offer.carriers[index]?.flightNumber}</p>}
                        </div>
                        <div className={styles.cardBottom}>
                            {leg.fare ? (
                                <div>
                                    {baggageLabel && <p>{baggageLabel}</p>}
                                    {leg.fare.refundConditions && (
                                        <p>{leg.fare.refundConditions}</p>
                                    )}
                                </div>
                            ) : leg.baggage ? (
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
                );
            })}
        </article>
    );
}

export function TransferCard({
    offer,
    passengers,
    flight,
    ...choice
}: OfferChoice & { offer: TransferOffer; passengers: number; flight: FlightOffer }): ReactElement {
    const photo = useOfferImage(offer.image);
    const capacity = offer.shuttle ? passengers : offer.seats;
    const fits = passengers <= capacity;
    const legs = transferSchedule(offer, passengers, flight);
    const roundTrip = legs.length > 1;
    const commonLuggage = legs.every(({ luggage }) => luggage === legs[0]?.luggage)
        ? legs[0]?.luggage
        : undefined;

    return (
        <article
            className={`${styles.itineraryCard} ${styles.transferCard}`}
            data-selected={choice.selected}
        >
            <header className={`${styles.row} ${styles.transferHeader}`}>
                <div className={styles.transferSummary}>
                    {photo.src && (
                        <img
                            className={styles.transferPhoto}
                            src={photo.src}
                            alt=""
                            width={104}
                            height={78}
                            loading="lazy"
                            onError={photo.onError}
                        />
                    )}
                    <div className={styles.transferHeading}>
                        <div className={styles.transferTitle}>
                            <h2>{offer.title}</h2>
                            <OfferRating rating={offer.rating} reviews={offer.reviews} />
                        </div>
                        {!offer.legs && (
                            <p className={styles.transferDetail}>
                                {offer.shuttle ? 'Групповой трансфер' : 'Индивидуальный трансфер'}
                            </p>
                        )}
                    </div>
                </div>
                <div className={styles.transferCost}>
                    <strong className={styles.price}>
                        {priceLabel(transferPrice(offer, passengers, roundTrip))}
                    </strong>
                    {!offer.legs && (
                        <p className={styles.transferDetail}>
                            {offer.shuttle
                                ? `${priceLabel(transferPrice(offer, 1, roundTrip))} / место × ${passengers}`
                                : 'За автомобиль'}
                        </p>
                    )}
                </div>
            </header>
            {legs.map((leg, index) => {
                const start = leg.departure.slice(0, 10);
                const arrivalDate = leg.arrival?.slice(0, 10);

                return (
                    <div className={styles.transferLeg} key={index}>
                        <div className={styles.transferLegInfo}>
                            {leg.arrival && (
                                <p className={styles.transferTime}>
                                    <time dateTime={leg.departure}>{leg.departure.slice(11)}</time>–
                                    <time dateTime={leg.arrival}>{leg.arrival.slice(11)}</time>
                                </p>
                            )}
                            <div className={styles.transferLegDetails}>
                                <p>
                                    {tripDateLabel({
                                        kind: 'round-trip',
                                        start,
                                        end:
                                            arrivalDate && arrivalDate !== start ? arrivalDate : '',
                                    })}
                                </p>
                                <p>
                                    {leg.from}{' '}
                                    <span
                                        className={styles.arrow}
                                        data-direction="right"
                                        role="img"
                                        aria-label="до"
                                    />{' '}
                                    {leg.to}
                                </p>
                            </div>
                        </div>
                        <div className={styles.transferLegCost}>
                            <p>{priceLabel(leg.price)}</p>
                            {leg.durationMinutes !== undefined && (
                                <p className={styles.transferDetail}>
                                    {leg.durationMinutes} мин в пути
                                </p>
                            )}
                            {!commonLuggage && leg.luggage && (
                                <p className={styles.transferDetail}>{leg.luggage}</p>
                            )}
                        </div>
                    </div>
                );
            })}
            <footer className={`${styles.cardBottom} ${styles.transferFooter}`}>
                <div className={styles.features}>
                    <span>
                        <img src={seats} width={17} height={17} alt="" />
                        {offer.shuttle ? `Мест: ${capacity}` : `1–${capacity} чел.`}
                    </span>
                    {(!offer.legs || commonLuggage) && (
                        <span>
                            <span className={styles.luggageIcon} aria-hidden="true" />
                            {offer.legs ? commonLuggage : `Багаж: до ${capacity}`}
                        </span>
                    )}
                    {!fits && <p className={styles.muted}>Недостаточно мест для вашей группы</p>}
                </div>
                <OfferSelectButton {...choice} disabled={!fits} />
            </footer>
        </article>
    );
}
