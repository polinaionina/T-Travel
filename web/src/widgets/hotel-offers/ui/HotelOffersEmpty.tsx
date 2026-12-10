import type { ReactElement } from 'react';

import { EmptyOffers } from '../../../shared/ui/offer-card/EmptyOffers';
import noHotels from '../assets/no-hotels.svg?no-inline';

export function HotelOffersEmpty({ editTripPath }: { editTripPath: string }): ReactElement {
    return (
        <EmptyOffers
            image={noHotels}
            width={266}
            title="Похоже, придётся расположиться в шалаше"
            description="На выбранные даты свободных отелей не нашлось. Попробуйте изменить даты поездки."
            to={editTripPath}
        />
    );
}
