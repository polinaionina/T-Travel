import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { createTripPath } from '../../../shared/routes';

export function MyTripsPage(): ReactElement {
    return (
        <>
            <h1>Мои поездки</h1>
            <Link to={createTripPath}>Создать поездку</Link>
        </>
    );
}
