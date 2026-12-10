import { useState } from 'react';
import type { ReactElement } from 'react';

import { HotelOfferCard } from '../../../entities/hotel-offer';
import type { HotelOffersState } from '../../../entities/hotel-offer';
import { Button } from '../../../shared/ui/button';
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
    nightSelection?: { count: number; onChange: (count: number) => void };
}

export function HotelOffers({
    state,
    onRetry,
    nights,
    selectedId,
    onSelect,
    editTripPath,
    rejectedIds,
    nightSelection,
}: HotelOffersProps): ReactElement {
    const [nightsInput, setNightsInput] = useState<string>();
    if (state.status === 'loading') return <p role="status">Загружаем предложения отелей…</p>;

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
        <>
            {nightSelection && (
                <label className={styles.nights}>
                    Количество ночей
                    <input
                        type="number"
                        min={1}
                        step={1}
                        value={nightsInput ?? nightSelection.count}
                        onChange={(event) => {
                            const { value, valueAsNumber } = event.currentTarget;
                            setNightsInput(value);
                            if (Number.isSafeInteger(valueAsNumber) && valueAsNumber >= 1)
                                nightSelection.onChange(valueAsNumber);
                        }}
                        onBlur={() => setNightsInput(undefined)}
                    />
                    <span>Цены указаны за одну ночь</span>
                </label>
            )}
            <ul className={styles.list} aria-label="Предложения отелей">
                {offers.map((offer) => {
                    const selected = offer.id === selectedId;
                    return (
                        <li key={offer.id}>
                            <HotelOfferCard
                                offer={offer}
                                nights={nightSelection ? '1 ночь' : nights}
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
        </>
    );
}
