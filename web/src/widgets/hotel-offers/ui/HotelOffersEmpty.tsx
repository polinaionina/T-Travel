import type { ReactElement } from 'react';

import { ButtonLink } from '../../../shared/ui/button';
import noHotels from '../assets/no-hotels.svg?no-inline';
import styles from './HotelOffers.module.css';

export function HotelOffersEmpty({ editTripPath }: { editTripPath: string }): ReactElement {
    return (
        <section className={styles.empty}>
            <img src={noHotels} alt="" width={266} height={200} />
            <h2>Похоже, придётся расположиться в шалаше</h2>
            <p>
                Для этого направления свободных отелей не нашлось. Попробуйте изменить параметры
                поездки.
            </p>
            <ButtonLink to={editTripPath} variant="secondary">
                Изменить параметры
            </ButtonLink>
        </section>
    );
}
