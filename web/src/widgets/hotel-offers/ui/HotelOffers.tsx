import type { ReactElement } from 'react';

import { HotelOfferCard } from '../../../entities/hotel-offer';
import type { HotelOffersState } from '../../../entities/hotel-offer';
import { Button } from '../../../shared/ui/button';
import { LoadingMessage } from '../../../shared/ui/LoadingMessage';
import { OfferSelectButton } from '../../../shared/ui/offer-card';
import { HotelOffersEmpty } from './HotelOffersEmpty';
import styles from './HotelOffers.module.css';

interface HotelOffersProps {
    state: HotelOffersState;
    onRetry: () => void;
    nights: string;
    selectedId?: string;
    onSelect: (id: string) => void;
    editTripPath: string;
    rejectedIds?: readonly string[];
    priceMultiplier?: number;
}

export function HotelOffers({
    state,
    onRetry,
    nights,
    selectedId,
    onSelect,
    editTripPath,
    rejectedIds,
    priceMultiplier = 1,
}: HotelOffersProps): ReactElement {
    if (state.status === 'loading')
        return <LoadingMessage>Загружаем предложения отелей…</LoadingMessage>;

    if (state.status === 'error') {
        return (
            <div className={styles.feedback}>
                <p role="alert">Не удалось загрузить отели</p>
                <Button variant="secondary" onClick={onRetry}>
                    Повторить
                </Button>
            </div>
        );
    }

    const offers = state.offers.filter(({ id }) => !rejectedIds?.includes(id));
    if (offers.length === 0) return <HotelOffersEmpty editTripPath={editTripPath} />;

    return (
        <ul className={styles.list} aria-label="Предложения отелей">
            {offers.map((offer) => {
                const selected = offer.id === selectedId;
                return (
                    <li key={offer.id}>
                        <HotelOfferCard
                            offer={{ ...offer, price: offer.price * priceMultiplier }}
                            nights={nights}
                            selected={selected}
                            action={
                                <OfferSelectButton
                                    selected={selected}
                                    onSelect={() => onSelect(offer.id)}
                                />
                            }
                        />
                    </li>
                );
            })}
        </ul>
    );
}
