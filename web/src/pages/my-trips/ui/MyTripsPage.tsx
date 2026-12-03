import type { ReactElement } from 'react';

import { createTripPath } from '../../../shared/routes';
import { ButtonLink } from '../../../shared/ui/button';
import styles from './MyTripsPage.module.css';

export function MyTripsPage(): ReactElement {
    return (
        <>
            <h1>Мои поездки</h1>
            <ButtonLink className={styles.createTripLink} to={createTripPath}>
                Создать поездку
            </ButtonLink>
        </>
    );
}
