import type { ReactElement, ReactNode } from 'react';

import { RatedOfferCard } from '../../../shared/ui/offer-card';
import type { HotelOffer } from '../api/hotel-offers';
import styles from './HotelOfferCard.module.css';

interface HotelOfferCardProps {
    offer: HotelOffer;
    nights: string;
    selected: boolean;
    action: ReactNode;
}

export function HotelOfferCard({
    offer,
    nights,
    selected,
    action,
}: HotelOfferCardProps): ReactElement {
    return (
        <RatedOfferCard
            title={offer.title}
            image={offer.image}
            rating={offer.rating}
            reviews={offer.reviews}
            price={offer.price}
            priceNote={`за ${nights}`}
            badge={
                <span className={styles.stars} role="img" aria-label={`Звёзд: ${offer.stars}`}>
                    {offer.stars}★
                </span>
            }
            selected={selected}
            action={action}
        >
            <p className={styles.location}>
                {offer.city} · {offer.distance} до центра
            </p>
            <p className={styles.cancellation}>Бесплатная отмена</p>
        </RatedOfferCard>
    );
}
