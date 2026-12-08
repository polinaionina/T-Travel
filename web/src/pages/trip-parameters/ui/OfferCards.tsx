import type { ReactElement, ReactNode } from 'react';

import { Button } from '../../../shared/ui/button';
import luggage from '../assets/offers/luggage.svg?no-inline';
import seats from '../assets/offers/seats.svg?no-inline';
import { priceLabel, transferPrice } from '../model/offer-options';
import type { FlightOffer, HotelOffer, TransferOffer } from '../model/offer-options';
import styles from './TripOffers.module.css';

interface OfferChoice {
    selected: boolean;
    onSelect: () => void;
}

function SelectOffer({
    selected,
    onSelect,
    disabled,
}: OfferChoice & { disabled?: boolean }): ReactElement {
    return (
        <Button
            size="compact"
            variant="secondary"
            aria-pressed={selected}
            onClick={onSelect}
            disabled={disabled}
        >
            {selected ? 'Выбрано' : 'Выбрать'}
        </Button>
    );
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
                <div className={styles.leg} key={leg.time}>
                    <div className={styles.legTimes}>
                        <p>{leg.time}</p>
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
                            <SelectOffer selected={selected} onSelect={onSelect} />
                        )}
                    </div>
                </div>
            ))}
        </article>
    );
}

function RatedCard({
    offer,
    price,
    priceNote,
    badge,
    children,
    selected,
    onSelect,
    disabled,
    kind,
}: OfferChoice & {
    offer: HotelOffer | TransferOffer;
    price: number;
    priceNote?: string;
    badge?: ReactNode;
    children: ReactNode;
    disabled?: boolean;
    kind: 'hotel' | 'transfer';
}): ReactElement {
    return (
        <article className={styles.ratedCard} data-selected={selected} data-kind={kind}>
            <img
                className={styles.offerImage}
                src={offer.image}
                alt=""
                width={kind === 'hotel' ? 246 : 272}
                height={kind === 'hotel' ? 246 : 272}
            />
            <div className={styles.ratedBody}>
                <div className={styles.row}>
                    <h2>{offer.title}</h2>
                    {badge}
                </div>
                <p className={styles.rating}>
                    <span>{offer.rating}</span> {offer.reviews}
                </p>
                {children}
                <div className={styles.cardBottom}>
                    <div className={styles.priced}>
                        <strong className={styles.price}>{priceLabel(price)}</strong>
                        {priceNote && <span className={styles.muted}>{priceNote}</span>}
                    </div>
                    <SelectOffer selected={selected} onSelect={onSelect} disabled={disabled} />
                </div>
            </div>
        </article>
    );
}

export function HotelCard({
    offer,
    nights,
    ...choice
}: OfferChoice & { offer: HotelOffer; nights: string }): ReactElement {
    return (
        <RatedCard
            {...choice}
            offer={offer}
            kind="hotel"
            price={offer.price}
            priceNote={`за ${nights}`}
            badge={<span className={styles.stars}>{offer.stars}★</span>}
        >
            <p className={styles.muted}>Стамбул · {offer.distance} до центра</p>
            <p>Бесплатная отмена</p>
        </RatedCard>
    );
}

export function TransferCard({
    offer,
    passengers,
    ...choice
}: OfferChoice & { offer: TransferOffer; passengers: number }): ReactElement {
    const capacity = offer.shuttle ? passengers : offer.seats;
    const fits = passengers <= capacity;

    return (
        <RatedCard
            {...choice}
            offer={offer}
            kind="transfer"
            price={transferPrice(offer, passengers)}
            disabled={!fits}
        >
            <div className={styles.details}>
                <p>{offer.description}</p>
                <p>
                    {offer.shuttle
                        ? `${priceLabel(offer.price)} / место × ${passengers}`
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
        </RatedCard>
    );
}
