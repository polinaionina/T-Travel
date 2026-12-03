import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { homePath } from '../../../shared/routes';

export function TripParametersPage(): ReactElement {
    return (
        <>
            <h1>Куда отправимся?</h1>
            <Link to={homePath}>Мои поездки</Link>
        </>
    );
}
