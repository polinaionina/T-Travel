import type { ReactElement } from 'react';

import { EmptyOffers } from '../../../shared/ui/offer-card/EmptyOffers';
import noHotels from '../assets/no-hotels.svg?no-inline';

export function HotelOffersEmpty({
    editTripPath,
    onRetry,
}: {
    editTripPath: string;
    onRetry?: () => void;
}): ReactElement {
    return (
        <EmptyOffers
            image={noHotels}
            width={266}
            title={
                onRetry
                    ? 'Упс, возникла ошибка при поиске отелей'
                    : 'Похоже, придётся расположиться в шалаше'
            }
            description={
                onRetry
                    ? 'Попробуйте ещё раз'
                    : 'На выбранные даты свободных отелей не нашлось. Попробуйте изменить даты поездки'
            }
            to={editTripPath}
            onRetry={onRetry}
        />
    );
}
